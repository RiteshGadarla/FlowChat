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

PRIMARY_MODEL = "models/gemini-3.1-flash-lite-preview"
BACKUP_MODEL = "models/gemma-3-27b-it"

async def _generate_with_model(model_name: str, prompt: str, temperature: float, max_retries: int) -> str:
    model = genai.GenerativeModel(model_name)
    for attempt in range(max_retries):
        try:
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
                logger.error(f"Error with {model_name}: {e}")
                raise

async def generate_gemini_response(prompt: str, temperature: float = 0.7, max_retries: int = 6) -> str:
    """
    Sends a prompt to the primary Gemini model. Falls back to the backup model on failure.
    """
    try:
        return await _generate_with_model(PRIMARY_MODEL, prompt, temperature, max_retries)
    except Exception as e:
        logger.warning(f"Primary model {PRIMARY_MODEL} failed. Falling back to backup model {BACKUP_MODEL}. Error: {e}")
        return await _generate_with_model(BACKUP_MODEL, prompt, temperature, 2)  # Fewer retries for backup

