import asyncio
import time
import os
import sys

# Add the backend directory to sys.path to allow imports from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.utils.llm import _generate_with_model, PRIMARY_MODEL, BACKUP_MODEL
from app.utils.db import execute_async_query
from app.utils.logger import logger

async def test_llm_speed():
    print("="*60)
    print("🚀 LLM Models Speed Test")
    print("="*60)
    
    prompt = "Explain the concept of database indexing in exactly 200 words."
    
    models_to_test = {
        "Primary": PRIMARY_MODEL,
        "Backup": BACKUP_MODEL
    }
    
    for role, model_name in models_to_test.items():
        print(f"\nTesting {role} Model: {model_name}")
        
        times = []
        for i in range(2):
            start_time = time.time()
            try:
                # We'll invoke it and wait
                response = await _generate_with_model(model_name, prompt, temperature=0.1, max_retries=1)
                end_time = time.time()
                duration = end_time - start_time
                times.append(duration)
                print(f"  Run {i+1}: {duration:.2f} seconds")
            except Exception as e:
                print(f"  Run {i+1} Failed: {str(e)}")
                
        if times:
            avg_time = sum(times) / len(times)
            print(f"  --> Average Time for {model_name}: {avg_time:.2f} seconds")

async def test_sql_speed():
    print("\n" + "="*60)
    print("🚀 SQL Execution Speed Test")
    print("="*60)
    
    database_name = "amazon_analytics"
    # A simple query and a slightly more complex query
    queries = [
        "SELECT COUNT(*) FROM users;",
        "SELECT category, SUM(price) FROM products JOIN order_items ON products.id = order_items.product_id GROUP BY category;"
    ]
    
    for idx, query in enumerate(queries):
        print(f"\nExecuting Query {idx+1}: {query}")
        start_time = time.time()
        try:
            result = await execute_async_query(query, database_name)
            end_time = time.time()
            duration = end_time - start_time
            row_count = len(result) if result else 0
            print(f"  Result: {row_count} rows returned")
            print(f"  Time taken: {duration:.4f} seconds")
        except Exception as e:
            print(f"  Query Failed: {str(e)}")

async def main():
    await test_llm_speed()
    await test_sql_speed()

if __name__ == "__main__":
    asyncio.run(main())
