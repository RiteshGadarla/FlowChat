import requests
import json

API_URL = "http://localhost:8000/api/query"

def test_query():
    payload = {
        "user_query": "What were the top 5 regions by sales last quarter?",
        "database_name": "postgres" # using the default DB for testing
    }
    
    print(f"Sending request to {API_URL}...")
    try:
        response = requests.post(API_URL, json=payload)
        response.raise_for_status()
        
        data = response.json()
        print("\n=== Success! ===")
        print("Final Answer:")
        print(data.get("final_answer"))
        print("\nVisualization Recommendations:")
        print(json.dumps(data.get("visualization_recommendations"), indent=2))
        
    except requests.exceptions.RequestException as e:
        print(f"\nRequest failed: {e}")
        if hasattr(e, 'response') and e.response is not None:
            print(f"Response body: {e.response.text}")

if __name__ == "__main__":
    test_query()
