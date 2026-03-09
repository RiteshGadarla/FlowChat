import os
import asyncio
import google.generativeai as genai
from dotenv import load_dotenv
from app.utils.logger import logger

load_dotenv()

# Initialize API Key
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Using gemini-2.5-flash-lite across the board to benefit from the higher 10 RPM quota
# MODEL_MAP = {
#     1: "models/gemini-3.1-flash-lite-preview",  # fastest / cheapest
#     2: "models/gemini-3-flash-preview",         # balanced speed + reasoning
#     3: "models/gemma-3-12b-it",                 # stronger reasoning
#     4: "models/gemma-3-27b-it"                  # highest quality
# }

MODEL_MAP = {
    1: "models/gemini-3.1-flash-lite-preview",  # fastest / cheapest
    2: "models/gemini-3.1-flash-lite-preview",       # balanced speed + reasoning
    3: "models/gemini-3.1-flash-lite-preview",                # stronger reasoning
    4: "models/gemini-3.1-flash-lite-preview"              # highest quality
}


async def generate_gemini_response(prompt: str, model_id: int, temperature: float = 0.7, max_retries: int = 6) -> str:
    """
    Sends a prompt to the specified Gemini model and returns the output with exponential backoff on 429 errors.
    """
    model_name = MODEL_MAP.get(model_id, "gemma-3-12b-it")
    model = genai.GenerativeModel(model_name)
    
    for attempt in range(max_retries):
        try:
            # Generate content asynchronously with temperature
            response = await model.generate_content_async(
                prompt,
                generation_config=genai.types.GenerationConfig(temperature=temperature)
            )
            return response.text
        except Exception as e:
            error_msg = str(e).lower()
            if "429" in error_msg or "quota" in error_msg or "rate limit" in error_msg or "exhausted" in error_msg:
                if attempt < max_retries - 1:
                    wait_time = (2 ** attempt) * 4 # Wait 4, 8, 16, 32... seconds
                    logger.warning(f"[Rate Limit] Hit for {model_name}. Retrying in {wait_time}s... (Attempt {attempt+1}/{max_retries})")
                    await asyncio.sleep(wait_time)
                else:
                    logger.error(f"Max retries reached for {model_name}: {e}")
                    raise
            else:
                # If it's a different error, just raise it immediately
                raise
