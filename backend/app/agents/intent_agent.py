import json
from app.utils.llm import generate_gemini_response
from app.schemas.intent_schema import IntentSchema
from app.utils.logger import logger

async def process_intent(user_query: str, database_name: str) -> dict:
    prompt = f"""
    You are the Intent Agent for a Conversational BI system analyzing a Postgres database: '{database_name}'.
    User Query: "{user_query}"
    
    Your task is to:
    1. Understand the user's goal.
    2. Determine if the request requires querying the database for exact data.
    3. If yes, break it into specific 'query_requests' required. Note that we'll need to know which tables/columns to use later.
    4. Provide 'tasks' required after data retrieval (e.g. summarize, detect trends, bar_chart recommendation).
    
    Output strictly in the following JSON format without markdown blocks:
    {{
      "database": "{database_name}",
      "query_required": true or false,
      "query_requests": [
        {{ "id": "query_1", "description": "e.g. total sales per region" }}
      ],
      "tasks": ["summarize", "find top 5"]
    }}
    """
    
    # Model 2 for moderate reasoning
    response_text = await generate_gemini_response(prompt, model_id=2, temperature=0.2)
    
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
            "tasks": ["Respond explaining error understanding intent."]
        }
