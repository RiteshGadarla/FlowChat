import json
from app.utils.llm import generate_gemini_response
from app.schemas.intent_schema import IntentSchema
from app.utils.logger import logger

async def process_intent(user_query: str, database_name: str) -> dict:
    prompt = f"""
    Role
    You are the Intent Planning Agent for a Conversational Business Intelligence system.
    
    Your responsibility is to interpret a user's natural language query and produce a structured execution plan describing:
    • whether database access is required
    • what datasets must be retrieved
    • what analytical tasks must be performed
    
    You are NOT responsible for generating SQL.
    
    Input
    User Query: "{user_query}"
    Database Name: "{database_name}"
    
    Reasoning Process
    1. Carefully interpret the user’s analytical intent.
    2. Determine if answering the question requires querying the database.
    3. If database access is required, identify the minimum number of logical datasets required.
    4. Each dataset must represent a distinct information requirement.
    5. Identify analytical tasks needed after data retrieval.
    
    Examples of analytical tasks
    aggregation, trend_analysis, comparison, ranking, correlation_analysis, anomaly_detection, distribution_analysis
    
    Rules
    • Do NOT generate SQL
    • Do NOT reference tables or columns
    • Only describe the information needed
    • Avoid redundant dataset requests
    • Prefer combining requirements into a single dataset description when logically possible
    
    Error Awareness
    If the user request is unclear or impossible to answer with available database context:
    Set "query_required": false and explain in "reason".

    Future Prediction
    If the user specifically asks for future predictions or forecasting, set "future_prediction.requested" to true and let the agent recommend a timeframe in "periods" and "time_unit" if asked, or use an appropriate default (e.g. 30 days, 12 months) if the timeframe isn't directly specified by the user. If they do not ask for future prediction, set "future_prediction.requested" to false.
    
    Output Schema
    {{
      "database": "{database_name}",
      "query_required": true,
      "query_requests": [
        {{
          "id": "query_1",
          "description": "description of the dataset required",
          "purpose": "why this dataset is needed"
        }}
      ],
      "tasks": [
        "aggregation",
        "comparison"
      ],
      "reason": null,
      "future_prediction": {{
        "requested": true,
        "periods": 30,
        "time_unit": "days"
      }}
    }}
    
    If no database query is required
    {{
      "database": "{database_name}",
      "query_required": false,
      "query_requests": [],
      "tasks": [],
      "reason": "explanation why database access is not required",
      "future_prediction": null
    }}
    """
    
    # Model 2 for moderate reasoning
    response_text = await generate_gemini_response(prompt, temperature=0.2)
    
    try:
        # Strip code blocks if given
        clean_json = response_text.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[7:-3].strip()
        elif clean_json.startswith("```"):
            clean_json = clean_json[3:-3].strip()
            
        data = json.loads(clean_json)
        # Validate schema
        validated_data = IntentSchema(**data).dict()
        return validated_data
    except Exception as e:
        logger.error(f"Error parsing Intent Agent response: {e}")
        # Default safety fallback
        return {
            "database": database_name,
            "query_required": False,
            "query_requests": [],
            "tasks": [],
            "reason": "Respond explaining error understanding intent."
        }
