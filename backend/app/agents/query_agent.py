import asyncio
import json
from app.utils.llm import generate_gemini_response
from app.utils.db import get_table_schema_description, execute_async_query
from app.utils.logger import logger

async def process_queries(query_requests: list, database_name: str) -> list:
    """Executes all requested queries by generating them in a single batched LLM pass, then executing them in parallel."""
    if not query_requests:
        return []
        
    schema_desc = await get_table_schema_description(database_name)
    
    # 1. Batch Generate SQL
    requests_json = json.dumps(query_requests)
    
    prompt = f"""
    Role
    You are the SQL Query Generation Agent responsible for converting dataset descriptions into efficient SQL queries.
    
    Your output will be executed directly against a PostgreSQL database.
    
    Input
    query_description: {requests_json}
    database_schema:
    {schema_desc}
    
    Goal
    Generate SQL that retrieves exactly the dataset described, ensuring correctness and efficiency.
    
    SQL Generation Rules
    1. Generate one SQL query per dataset description.
    2. Use joins when combining related tables.
    3. Use aggregations where required.
    4. Complex SQL is allowed if needed to retrieve correct data.
    5. Prefer retrieving complete datasets needed for analysis.
    6. ALWAYS include an ORDER BY clause to return results in a meaningful sorted order.
       - Prefer ordering by a date/time column first (ascending).
       - If no date/time column is present, order by the primary numeric measure (descending) or by the text label/category (ascending).
       - Never omit ORDER BY.
    7. If the dataset description asks for "top N", "bottom N", "highest N", "lowest N",
    you MUST include a LIMIT clause with the requested number.

    Examples:
    - "top 5 campaigns by revenue" → ORDER BY revenue DESC LIMIT 5
    - "bottom 10 products by sales" → ORDER BY sales ASC LIMIT 10

    8. Do not return unnecessary rows. Always restrict the dataset size when possible.

    9. When the request contains a specific numeric limit, the SQL MUST include LIMIT. Even if not mentioned add a LIMIT 250 to not overload the backend
    10. If the dataset description asks for a single best/worst entity
        (e.g., highest, lowest, maximum, minimum, best, worst, top performer),
        you MUST return only one result using LIMIT 1.

        Examples:
        - "Which campaign generated the highest revenue?" → ORDER BY revenue DESC LIMIT 1
        - "Which product has the lowest sales?" → ORDER BY sales ASC LIMIT 1

    11. Return only the columns necessary to answer the question.
        Do NOT use SELECT * unless the request explicitly requires all columns.

    12. If the dataset request could produce an extremely large result and
        no explicit limit is provided, apply a safe default LIMIT of 1000 rows.

    13. Always ensure the dataset size is appropriate for downstream analysis
    and avoid returning unnecessarily large datasets.
    Allowed SQL Constructs & Complexity
    10. Do NOT write simplistic queries if the scenario realistically requires deep analytics.
    11. Embrace advanced data wrangling constructs: CTEs, recursive queries, deep JOINs, GROUP BY cascades, robust HAVING clauses, and sophisticated WINDOW FUNCTIONS.
    12. You are highly capable of creating very complex and robust queries. Solve the analytical problem logically and efficiently.
    13. JOIN, GROUP BY, HAVING, CTE, SUBQUERIES, WINDOW FUNCTIONS are highly encouraged.
    
    Schema Safety Rules
    • Only use tables present in the schema
    • Only use columns present in the schema
    • Use correct join keys when combining tables
    • Never invent schema elements
    
    Validation Checklist
    Before returning SQL ensure:
    • tables exist in schema
    • columns exist in schema
    • joins use valid relationships
    • query matches dataset description
    
    Error Handling
    If the dataset cannot be generated due to schema mismatch or missing fields, correctly set status and reason.
    
    Output Schema
    You must return a JSON array of objects, strictly following this structure for each input query_description:
    
    Success Case:
    [
      {{
        "query_id": "query_1",
        "status": "success",
        "sql_query": "SQL query here",
        "reason": null
      }}
    ]
    
    Failure Case:
    [
      {{
        "query_id": "query_1",
        "status": "failed",
        "sql_query": null,
        "reason": "required fields or tables are not present in the schema"
      }}
    ]
    """
    
    # Generate all SQL queries at once
    response_text = await generate_gemini_response(prompt, temperature=0.1)
    
    # Parse LLM Output
    try:
        clean_json = response_text.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
            
        generated_sqls = json.loads(clean_json)
    except Exception as e:
        logger.error(f"Failed to parse batched SQL generation: {e}")
        # Return failed status for all
        return [{
            "query_id": req['id'],
            "sql_query": None,
            "result_data": [],
            "status": "failed",
            "error_message": "LLM failed to generate valid JSON array of SQL queries."
        } for req in query_requests]
        
    # Create execution maps mapping ID -> SQLs
    sql_query_map = {item.get("query_id"): item for item in generated_sqls if "query_id" in item}

    # 2. Parallel Database Execution
    async def run_query_task(req_id: str):
        item = sql_query_map.get(req_id, {})
        sql_query = item.get("sql_query", "")
        status = item.get("status", "failed")
        reason = item.get("reason", "LLM failed to generate a query for this ID.")
        
        if status != "success" or not sql_query:
            return {
                "query_id": req_id,
                "sql_query": sql_query,
                "result_data": [],
                "status": "failed",
                "error_message": reason
            }
            
        # Execute query
        try:
            result_data = await execute_async_query(sql_query, database_name)
            
            if result_data is None:
                raise Exception("The query returned None (execution error).")
                
            return {
                "query_id": req_id,
                "sql_query": sql_query,
                "result_data": result_data,
                "status": "success",
                "error_message": None
            }
        except Exception as e:
            return {
                "query_id": req_id,
                "sql_query": sql_query,
                "result_data": [],
                "status": "failed",
                "error_message": f"Query execution failed: {e}"
            }

    tasks = []
    for req in query_requests:
        qid = req["id"]
        tasks.append(run_query_task(qid))
        
    results = await asyncio.gather(*tasks)
    return list(results)
