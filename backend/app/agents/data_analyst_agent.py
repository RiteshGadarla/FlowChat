import json
import asyncio
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger

CHUNK_SIZE = 2500 # Increased to maximize models rich 1M context capabilities

async def extract_chunk_insights(data: list, query_id: str) -> dict:
    """Extracts granular insights from a data chunk or entire dataset."""
    prompt = f"""
    Role
    You are the Data Analysis Agent responsible for extracting insights from datasets returned by SQL queries.
    
    Your job is to produce objective, data-driven insights.
    
    Input
    query results datasets:
    {json.dumps(data, indent=2, default=str)}
    
    Insight Generation Rules
    Insights must be based only on observed data values.
    
    Valid insights include
    trend detection, pattern identification, distribution analysis, ranking insights, correlations, outliers
    
    Important Restrictions
    • Do NOT hallucinate insights
    • Do NOT assume missing data
    • If dataset is empty, report it clearly
    • If dataset is too small for meaningful insights, state it
    
    Error Handling
    If the dataset is empty or invalid, return a structured explanation.
    
    Output Schema
    {{
      "query_id": "{query_id}",
      "status": "success",
      "analysis_summary": "...",
      "insights": [
        "...",
        "..."
      ]
    }}
    """
    
    # Using model 3 for strong reasoning and large context
    response = await generate_gemini_response(prompt, temperature=0.4)
    try:
        clean_json = response.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
        
        parsed = json.loads(clean_json)
        return parsed
    except Exception as e:
        logger.error(f"Error parsing insights: {e}")
        return {
            "query_id": query_id,
            "status": "failed",
            "analysis_summary": None,
            "insights": [],
            "reason": f"Failed to parse analysis: {e}"
        }

async def merge_insights(chunk_results: list, query_id: str) -> dict:
    """Merges multiple chunk insights into a final comprehensive summary."""
    prompt = f"""
    Role
    You are the Data Analysis Agent responsible for merging multiple data analysis chunk summaries into a single cohesive summary.
    
    Input
    Chunk Analysis Summaries:
    {json.dumps(chunk_results, indent=2, default=str)}
    
    Instructions:
    Combine the partial summaries and insights into one definitive analysis summary and list of distinct insights.
    Remove redundant insights and consolidate common trends.
    
    Output Schema
    {{
      "query_id": "{query_id}",
      "status": "success",
      "analysis_summary": "...",
      "insights": [
        "...",
        "..."
      ]
    }}
    """
    
    response = await generate_gemini_response(prompt, temperature=0.3)
    try:
        clean_json = response.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
        
        parsed = json.loads(clean_json)
        return parsed
    except Exception as e:
        logger.error(f"Error parsing merged insights: {e}")
        return {
            "query_id": query_id,
            "status": "failed",
            "analysis_summary": None,
            "insights": [],
            "reason": f"Failed to merge chunk analysis: {e}"
        }

async def analyze_dataset(query_result: dict) -> dict:
    """Analyzes a single dataset resulting from a query."""
    query_id = query_result.get("query_id", "unknown_query")
    
    # We operate on the result_data_with_predictions if available, otherwise fallback
    data = query_result.get("result_data_with_predictions", query_result.get("result_data", query_result.get("result_data_aggregated", [])))
    
    if not data:
        return {
            "query_id": query_id,
            "status": "no_data",
            "analysis_summary": "dataset returned no rows",
            "insights": []
        }
        
    # Aggressive row truncation to protect API usage (target < 100k chars)
    # Average JSON row is ~200 chars. 100,000 / 200 = ~500 rows.
    if len(data) > 500:
        data = data[:500]

    # Perform chunking if data is still too large
    if len(data) > CHUNK_SIZE:
        chunks = [data[i:i + CHUNK_SIZE] for i in range(0, len(data), CHUNK_SIZE)]
        chunk_results = []
        for chunk in chunks:
            # Process sequentially to avoid 429 parallel firing rate limits 
            res = await extract_chunk_insights(chunk, query_id)
            chunk_results.append(res)
        
        # Merge the chunk results
        return await merge_insights(chunk_results, query_id)
    else:
        return await extract_chunk_insights(data, query_id)

async def process_analyses(query_results: list) -> list:
    """Analyzes all query datasets in parallel."""
    
    async def get_failed_analysis(result):
        return {
            "query_id": result.get("query_id", "unknown"),
            "status": "failed",
            "analysis_summary": "Query failed: " + str(result.get("error_message", "Unknown error")),
            "insights": [],
            "reason": "query execution failed"
        }

    analysis_tasks = []
    for result in query_results:
        if result.get("status") == "success":
            analysis_tasks.append(analyze_dataset(result))
        else:
            analysis_tasks.append(get_failed_analysis(result))
            
    results = []
    for task in analysis_tasks:
        results.append(await task)
        
    return results
