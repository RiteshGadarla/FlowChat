import json
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger

GRAPH_TYPES = ["bar_chart", "line_chart", "pie_chart", "scatter_plot", "histogram", "area_chart"]

async def synthesize_final_response(tasks: list, analysis_results: list, user_query: str) -> dict:
    
    # Prepare inputs for the LLM
    analysis_str = json.dumps(analysis_results, indent=2)
    tasks_str = json.dumps(tasks)
    
    prompt = f"""
    Role
    You are the Final Response Generation Agent.
    
    You must produce the final answer to the user's question using:
    • insights from the Data Analyst Agent
    • analysis tasks identified by the Intent Agent
    • query outputs
    
    Input
    User Query: "{user_query}"
    Requested Tasks: {tasks_str}
    Analysis Results:
    {analysis_str}
    Available Graph Types: {", ".join(GRAPH_TYPES)}
    
    Responsibilities
    1. Directly answer the user's question.
    2. Interpret analytical insights clearly.
    3. Provide concise business explanations.
    4. Recommend meaningful visualizations when appropriate.
    
    Visualization Rules
    Recommend graphs based on data structure.
    
    Category comparison → bar_chart
    Time trend → line_chart
    Distribution → histogram
    Relationship → scatter_plot
    
    Only recommend visualizations that add analytical value.
    
    Error Handling
    If datasets were empty or analysis failed:
    • Clearly state that data was insufficient
    • Provide partial explanation if possible
    
    Output Schema
    
    Success Case
    {{
      "status": "success",
      "final_answer": "...",
      "visualization_recommendations": [
        {{
          "query_id": "query_1",
          "graph_type": "bar_chart",
          "reason": "appropriate for comparing category values"
        }}
      ]
    }}
    
    Partial Data Case
    {{
      "status": "partial",
      "final_answer": "...",
      "visualization_recommendations": [],
      "reason": "some datasets returned insufficient data"
    }}
    
    Failure Case
    {{
      "status": "failed",
      "final_answer": null,
      "visualization_recommendations": [],
      "reason": "unable to generate insights due to missing data"
    }}
    """
    
    # Model 3 for standard response or 4 if needed. Let's stick with 3 for consistency.
    response = await generate_gemini_response(prompt, temperature=0.5)
    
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
            "status": "failed",
            "final_answer": "An error occurred while synthesizing the final insights.",
            "visualization_recommendations": [],
            "reason": str(e)
        }
