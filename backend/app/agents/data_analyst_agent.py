import json
import asyncio
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger

async def extract_final_insights(data: list) -> tuple:
    """Extracts granular insights from the aggregated data."""
    prompt = f"""
    You are the Data Analyst Agent extracting business insights from an aggregated dataset.
    Aggregated Data:
    {json.dumps(data, indent=2)}
    
    Tasks:
    1. Identify key trends, patterns, and anomalies.
    2. Compare categories directly and draw statistical generalizations.
    3. Determine the business relevance of these numbers.
    
    Return STRICTLY this JSON format (no markdown):
    {{
      "analysis_summary": "A comprehensive summary of the dataset as a whole.",
      "insights": ["Sales clearly peaked due to X", "Region A underperformed significantly compared to B"]
    }}
    """
    
    # Using model 3 for strong reasoning and large context
    response = await generate_gemini_response(prompt, model_id=3, temperature=0.4)
    try:
        clean_json = response.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
        
        parsed = json.loads(clean_json)
        return parsed.get("analysis_summary", "Summary unnavailable."), parsed.get("insights", [])
    except Exception as e:
        logger.error(f"Error parsing insights: {e}")
        return "Failed to parse analysis.", ["Unable to parse distinct insights due to formatting error."]

async def analyze_dataset(query_result: dict) -> dict:
    """Analyzes a single dataset resulting from a query."""
    query_id = query_result["query_id"]
    
    # We now operate strictly on the aggregated data payload
    data = query_result.get("result_data_aggregated", [])
    
    if not data:
        return {
            "query_id": query_id,
            "analysis_summary": "No aggregated data returned for this query.",
            "insights": []
        }
        
    analysis_summary, insights = await extract_final_insights(data)
    
    return {
        "query_id": query_id,
        "analysis_summary": analysis_summary,
        "insights": insights
    }

async def process_analyses(query_results: list) -> list:
    """Analyzes all query datasets in parallel."""
    
    async def get_failed_analysis(result):
        return {
            "query_id": result["query_id"],
            "analysis_summary": "Query failed: " + str(result.get("error_message")),
            "insights": []
        }

    analysis_tasks = []
    for result in query_results:
        if result.get("status") == "success":
            analysis_tasks.append(analyze_dataset(result))
        else:
            analysis_tasks.append(get_failed_analysis(result))
            
    results = await asyncio.gather(*analysis_tasks)
    return list(results)
