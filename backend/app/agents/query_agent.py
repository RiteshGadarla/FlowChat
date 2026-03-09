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
    You are the SQL Generation Agent.
    Database: {database_name}
    Schema Info:
    {schema_desc}
    
    Here is a list of objectives:
    {requests_json}
    
    Write TWO valid PostgreSQL queries for EVERY objective in the list:
    1. A raw query (`sql_query_raw`) that retrieves the detailed records (e.g. `SELECT * FROM ...`).
    2. An aggregated query (`sql_query_aggregated`) that performs data aggregations, calculations, grouping, ordering, and limits directly in the SQL (e.g. `SELECT category, SUM(revenue)...`).
    
    Return STRICTLY this JSON format (no markdown code blocks, do not wrap in ```json):
    [
      {{
        "id": "query_1",
        "sql_query_raw": "SELECT * ...",
        "sql_query_aggregated": "SELECT category, SUM(revenue) ..."
      }}
    ]
    """
    
    # Generate all SQL queries at once
    response_text = await generate_gemini_response(prompt, model_id=3, temperature=0.1)
    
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
            "sql_query_raw": "",
            "sql_query_aggregated": "",
            "result_data_raw": [],
            "result_data_aggregated": [],
            "status": "failed",
            "error_message": "LLM failed to generate valid JSON array of SQL queries."
        } for req in query_requests]
        
    # Create execution maps mapping ID -> SQLs
    sql_raw_map = {item["id"]: item.get("sql_query_raw", "") for item in generated_sqls if "id" in item}
    sql_agg_map = {item["id"]: item.get("sql_query_aggregated", "") for item in generated_sqls if "id" in item}

    # 2. Parallel Database Execution
    async def run_query_task(req_id: str, sql_raw: str, sql_agg: str):
        if not sql_raw and not sql_agg:
            return {
                "query_id": req_id,
                "sql_query_raw": "",
                "sql_query_aggregated": "",
                "result_data_raw": [],
                "result_data_aggregated": [],
                "status": "failed",
                "error_message": "No SQL constructed for this query ID."
            }
            
        # Execute both queries concurrently
        try:
            raw_task = asyncio.create_task(execute_async_query(sql_raw, database_name) if sql_raw else asyncio.sleep(0, result=[]))
            agg_task = asyncio.create_task(execute_async_query(sql_agg, database_name) if sql_agg else asyncio.sleep(0, result=[]))
            
            result_data_raw, result_data_aggregated = await asyncio.gather(raw_task, agg_task)
            
            if result_data_raw is None or result_data_aggregated is None:
                raise Exception("One of the queries returned None (execution error).")
                
            return {
                "query_id": req_id,
                "sql_query_raw": sql_raw,
                "sql_query_aggregated": sql_agg,
                "result_data_raw": result_data_raw or [],
                "result_data_aggregated": result_data_aggregated or [],
                "status": "success",
                "error_message": None
            }
        except Exception as e:
            return {
                "query_id": req_id,
                "sql_query_raw": sql_raw,
                "sql_query_aggregated": sql_agg,
                "result_data_raw": [],
                "result_data_aggregated": [],
                "status": "failed",
                "error_message": f"Query execution failed: {e}"
            }

    tasks = []
    for req in query_requests:
        qid = req["id"]
        tasks.append(run_query_task(qid, sql_raw_map.get(qid, ""), sql_agg_map.get(qid, "")))
        
    results = await asyncio.gather(*tasks)
    return list(results)
