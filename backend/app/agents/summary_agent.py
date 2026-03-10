import json
from app.utils.llm import generate_gemini_response
from app.utils.logger import logger

GRAPH_TYPES = ["bar", "line", "area", "scatter", "pie", "histogram", "table", "kpi"]

async def synthesize_final_response(tasks: list, analysis_results: list, user_query: str) -> dict:
    
    # Prepare inputs for the LLM
    analysis_str = json.dumps(analysis_results, indent=2, default=str)
    tasks_str = json.dumps(tasks, default=str)
    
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
    Available Chart Types: {", ".join(GRAPH_TYPES)}
    
    Responsibilities
    1. Directly answer the user's question.
    2. Interpret analytical insights clearly.
    3. Provide concise business explanations.
    4. Recommend meaningful charts (bar, line, etc.) when appropriate.
    5. ALWAYS include a 'table' visualization recommendation for every queried dataset to display the extracted SQL data.
    
    Visualization Rules
    Recommend charts based on data structure.
    
    Category comparison → bar
    Time trend → line, area
    Distribution → histogram
    Relationship → scatter
    Proportional/Part-To-Whole → pie
    Raw Data Display → table
    Single Key Metric → kpi
    
    Only recommend visualizations that add analytical value. You must specify the data keys.
    For 'bar', 'line', 'area', 'scatter': provide 'xKey' and 'yKey'.
    For 'pie': provide 'xKey' (name of category) and 'yKey' (value of category).
    For 'histogram': provide 'xKey'.
    For 'kpi': provide 'nameKey' (title) and 'value' (the metric itself).
    For 'table': omit keys.
    
    Error Handling
    If datasets were empty or analysis failed:
    • Clearly state that data was insufficient
    • Provide partial explanation if possible
    
    Consistency Verification (CRITICAL)
    • Your text summary MUST match the numbers in the recommended charts and tables.
    • Double-check categories and total values before generating the final_answer.
    
    Output Schema
    
    Success Case
    {{
      "status": "success",
      "final_answer": "...",
      "visualization_recommendations": [
        {{
          "query_id": "query_1",
          "chartType": "bar",
          "title": "Total Sales by Category",
          "reason": "appropriate for comparing category values",
          "xKey": "category_name",
          "yKey": "total_sales"
        }},
        {{
          "query_id": "query_2",
          "chartType": "kpi",
          "title": "Overall Revenue Target",
          "reason": "Highlight overall metric",
          "nameKey": "Total Revenue",
          "value": "$15,000"
        }},
        {{
          "query_id": "query_3",
          "chartType": "table",
          "title": "Detailed Sales Records",
          "reason": "Show raw detailed records"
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
