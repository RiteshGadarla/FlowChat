import re
import json
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger
from sqlalchemy import text
from app.core.database import engine

# ──────────────────────────────────────────────────────────────
#   CHART TYPE DETECTION (unchanged + minor robustness)
# ──────────────────────────────────────────────────────────────
def get_chart_type_and_config(data):
    if not data.get("rows"):
        return "table", {"chartType": "table", "data": []}
        
    cols = data["columns"]
    if not cols or not data["rows"]:
        return "table", {"chartType": "table", "data": []}
        
    row_0 = data["rows"][0]
    
    def is_numeric(val):
        if val is None: return False
        if isinstance(val, (int, float)): return True
        if isinstance(val, str):
            cleaned = val.replace(",", "").replace("%", "").strip()
            return cleaned.replace(".", "").replace("-", "").isdigit()
        return False

    def looks_like_date(s):
        if not isinstance(s, str): return False
        return bool(re.match(r'^\d{1,2}-\d{1,2}-\d{4}$', s.strip()))

    if len(cols) == 1 and is_numeric(row_0[0]):
        return "kpi", {"chartType": "kpi", "nameKey": cols[0], "value": row_0[0]}

    if len(cols) >= 2:
        x_val, y_val = row_0[0], row_0[1]
        if looks_like_date(x_val) and is_numeric(y_val):
            return "line", {
                "chartType": "line",
                "data": [dict(zip(cols, r)) for r in data["rows"]],
                "xKey": cols[0],
                "yKey": cols[1],
            }
        if not is_numeric(x_val) and is_numeric(y_val):
            return "bar", {
                "chartType": "bar",
                "data": [dict(zip(cols, r)) for r in data["rows"]],
                "xKey": cols[0],
                "yKey": cols[1],
            }
        if is_numeric(x_val) and is_numeric(y_val):
            return "scatter", {
                "chartType": "scatter",
                "data": [dict(zip(cols, r)) for r in data["rows"]],
                "xKey": cols[0],
                "yKey": cols[1],
            }

    return "table", {"chartType": "table", "data": [dict(zip(cols, r)) for r in data["rows"]]}


def execute_sql(sql: str):
    if not sql.strip().lower().startswith("select"):
        raise Exception("Only SELECT queries allowed")


    try:
        with engine.connect() as conn:
            result = conn.execute(text(sql))
            rows = result.fetchall()
            cols = result.keys()

        import datetime
        formatted_rows = []
        for r in rows:
            new_row = []
            for val in r:
                if isinstance(val, (datetime.datetime, datetime.date)):
                    new_row.append(val.strftime('%b %d, %Y'))
                else:
                    new_row.append(val)
            formatted_rows.append(new_row)

        return {
            "columns": list(cols),
            "rows": formatted_rows
        }
    except Exception as e:
        raise Exception(f"Query execution failed: {str(e)}") from e


# ──────────────────────────────────────────────────────────────
#   MAIN QUERY PROCESSOR
# ──────────────────────────────────────────────────────────────
async def process_chat_query(dataset_name: str, question: str) -> dict:
    from sqlalchemy.orm import Session
    from app.core.database import SessionLocal
    from app.models.dataset_model import Dataset

    logger.info(f"--- Pipeline Start: Question = '{question}' | Dataset = '{dataset_name}' ---")
    
    db = SessionLocal()
    table_name = None
    try:
        dataset = db.query(Dataset).filter(
            (Dataset.name == dataset_name) | (Dataset.table_name == dataset_name)
        ).order_by(Dataset.uploaded_at.desc()).first()
        if dataset:
            table_name = dataset.table_name
    finally:
        db.close()

    if not table_name:
        table_name = dataset_name.replace(".csv", "").replace(" ", "_").replace("-", "_").lower()

    # Get schema
    logger.info(f"Step 1: Fetching schema for table '{table_name}'")
    schema_query = f"""
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = '{table_name}'
    """
    try:
        schema_data = execute_sql(schema_query)
        if not schema_data["rows"]:
            raise ValueError(f"Table '{table_name}' has no columns or does not exist")
    except Exception as e:
        return {
            "analysis": f"Schema error: {str(e)}",
            "data": {"columns": [], "rows": []},
            "chart_type": "table",
            "response": f"Cannot load table schema: {str(e)}",
            "charts": []
        }

    columns_info = [f"{r[0]} ({r[1]})" for r in schema_data["rows"]]
    schema_str = "\n".join(columns_info)

    # ── STRONGER PROMPT ─────────────────────────────────────────────
    sql_prompt = f"""You are a strict PostgreSQL SQL generator.

Table: {table_name}

Columns:
{schema_str}

Important context: Treat 'date' or timestamp formatted string columns naturally if they hold valid SQL date types.
If the LLM or DB errors due to chronological operations natively, utilize standard postgres functions like ::date without excessive TO_DATE unless required.
Use exact date calculations naturally. If calculating relative periods (e.g. "last 6 months", "this year"), evaluate them relative to the MAXIMUM date in the table rather than CURRENT_DATE, because the dataset might be historical. Example:
date >= (SELECT MAX(date) FROM {table_name}) - INTERVAL '6 months'

CHART GENERATION RULE:
Unless the user specifically asks for raw lists, ALWAYS aggregate the data (e.g., using GROUP BY) to return exactly 2 columns:
Column 1: The category or date (for the X-axis). MUST use a readable alias like "Month", "Date", "Campaign", etc.
Column 2: The aggregated numeric metric (for the Y-axis, like SUM, AVG). MUST use a readable descriptive alias like "ROI", "Revenue", "Total Sales", etc.
This guarantees our frontend can render Line or Bar charts! Example: SELECT date_trunc('month', date)::date AS "Month", AVG(roi) AS "Average ROI"

Question: {question}

Return **ONLY** the SQL query – no markdown, no explanation, no ```sql
"""

    logger.info("Step 2: Sending schema to LLM to generate SQL")
    raw_sql = await generate_gemini_response(sql_prompt, temperature=0.0)
    sql = raw_sql.strip()

    # Clean LLM garbage
    sql = re.sub(r'^```sql\s*', '', sql, flags=re.IGNORECASE)
    sql = re.sub(r'\s*```$', '', sql)
    sql = sql.strip(' ;')

    logger.info(f"Generated SQL:\n{sql}")

    # Execute
    logger.info(f"Step 3: Executing generated SQL on PostgreSQL")
    try:
        result_data = execute_sql(sql)
        if not result_data["rows"]:
            return {
                "analysis": "No data found in the selected period.",
                "data": {"columns": [], "rows": []},
                "chart_type": "table",
                "response": "No matching records found.",
                "charts": []
            }
    except Exception as e:
        logger.error(f"Query failed:\nSQL:\n{sql}\nError: {str(e)}")
        return {
            "analysis": f"Query execution failed: {str(e)}",
            "data": {"columns": [], "rows": []},
            "chart_type": "table",
            "response": f"Analysis failed due to database error: {str(e)}",
            "charts": []
        }

    # Summarize
    logger.info("Step 4: Sending query results to LLM for final analysis summary")
    data_json = json.dumps(result_data, default=str)[:10000] + "..." if len(json.dumps(result_data, default=str)) > 10000 else json.dumps(result_data, default=str)

    summary_prompt = f"""You are a concise business analyst.
Question: {question}

Raw data (JSON):
{data_json}

Answer the question clearly. If ROI appears, explain calculation briefly (usually (revenue - cost)/cost).
Use simple language, highlight key figures."""

    analysis = await generate_gemini_response(summary_prompt, temperature=0.3)

    logger.info("Step 5: Detecting optimal chart structure")
    chart_type, config = get_chart_type_and_config(result_data)
    
    logger.info("--- Pipeline Completion: Returning Chart & Insights ---")
    return {
        "chart_type": chart_type,
        "data": result_data,
        "analysis": analysis,
        "response": analysis,
        "charts": [config] if config.get("data") or config.get("value") else []
    }
