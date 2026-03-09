import asyncio
import os
import sys

# Add the project root to the sys.path in order to import the app modules properly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.utils.llm import generate_gemini_response, MODEL_MAP

async def test_models():
    # Prompt to test creativity
    prompt = "Write a one-sentence story about a robotic bee."
    temperature = 0.9

    print("Make sure your GEMINI_API_KEY is properly set in the .env file!\n")

    # Testing Model ID 1 (gemini-2.5-flash-lite)
    print(f"Testing Model 1 ({MODEL_MAP.get(1)})...")
    try:
        response_1 = await generate_gemini_response(prompt, model_id=1, temperature=temperature)
        print(f"Response: {response_1.strip()}\n")
    except Exception as e:
        print(f"Failed Model 1: {e}\n")

    # Testing Model ID 2 (gemini-2.5-flash)
    print(f"Testing Model 2 ({MODEL_MAP.get(2)})...")
    try:
        response_2 = await generate_gemini_response(prompt, model_id=2, temperature=temperature)
        print(f"Response: {response_2.strip()}\n")
    except Exception as e:
        print(f"Failed Model 2: {e}\n")

if __name__ == "__main__":
    asyncio.run(test_models())
