import asyncio
import os
import sys

# Add the project root to the sys.path in order to import the app modules properly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.utils.llm import generate_gemini_response

async def test_models():
    # Prompt to test creativity
    prompt = "Write a one-sentence story about a robotic bee."
    temperature = 0.9

    print("Make sure your GEMINI_API_KEY is properly set in the .env file!\n")

    # Testing general LLM utility
    print("Testing generate_gemini_response...")
    try:
        response_1 = await generate_gemini_response(prompt, temperature=temperature)
        print(f"Response: {response_1.strip()}\n")
    except Exception as e:
        print(f"Failed generate_gemini_response: {e}\n")

if __name__ == "__main__":
    asyncio.run(test_models())
