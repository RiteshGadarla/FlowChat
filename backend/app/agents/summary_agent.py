import json
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger

GRAPH_TYPES = ["bar_chart", "line_chart", "pie_chart", "scatter_plot", "histogram", "area_chart"]

async def synthesize_final_response(tasks: list, analysis_results: list, user_query: str) -> dict:
    
    # Prepare inputs for the LLM
    analysis_str = json.dumps(analysis_results, indent=2)
    tasks_str = json.dumps(tasks)
    
    prompt = f"""
    You are the Summary Agent for a Conversational BI system.
    User Query: "{user_query}"
    Requested Tasks: {tasks_str}
    Analysis Results:
    {analysis_str}
    Available Graph Types: {", ".join(GRAPH_TYPES)}
    
    Your job is to:
    1. Answer the user's query clearly using the provided data insights.
    2. Suggest visually compelling graphs based on the data queried.
    
    Return STRICTLY this JSON format (no markdown):
    {{
      "final_answer": "Your detailed business-friendly answer here incorporating insights.",
      "visualization_recommendations": [
        {{
          "query_id": "query_1",
          "graph_type": "bar_chart",
          "reason": "Explain why this graph is optimal for this dataset."
        }}
      ]
    }}
    """
    
    # Model 3 for standard response or 4 if needed. Let's stick with 3 for consistency.
    response = await generate_gemini_response(prompt, model_id=3, temperature=0.5)
    
    try:
        clean_json = response.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
            
        data = json.loads(clean_json)
        return data
    except Exception as e:
        logger.error(f"Error parsing Final Summary Agent response: {e}")
        return {
            "final_answer": "An error occurred while synthesizing the final insights.",
            "visualization_recommendations": []
        }
