import asyncio
import json
from unittest.mock import patch, AsyncMock

# Mock out DB calls and LLM calls
async def mock_execute_async_query(sql, db):
    # Return some mock time-series data
    return [
        {"ds": "2023-01-01", "sales": 100},
        {"ds": "2023-01-02", "sales": 110},
        {"ds": "2023-01-03", "sales": 105},
        {"ds": "2023-01-04", "sales": 120},
        {"ds": "2023-01-05", "sales": 130},
        {"ds": "2023-01-06", "sales": 125},
        {"ds": "2023-01-07", "sales": 140},
    ]

async def mock_generate_gemini_response(prompt, temperature=0.5):
    if "Intent" in prompt:
        return '''{
          "database": "test_db",
          "query_required": true,
          "needs_context": false,
          "use_previous_results": false,
          "query_requests": [{"id": "q1", "description": "sales", "purpose": "test"}],
          "tasks": ["trend_analysis"],
          "reason": null,
          "future_prediction": {"requested": true, "periods": 3, "time_unit": "days"}
        }'''
    if "SQL Query Generation" in prompt:
        return '''[{"query_id": "q1", "status": "success", "sql_query": "SELECT * FROM sales", "reason": null}]'''
    if "Data Analysis Agent" in prompt:
        return '''{"query_id": "q1", "status": "success", "analysis_summary": "Analysis completed.", "insights": ["Sales are trending up."]}'''
    if "Final Summary Agent" in prompt:
        return '''{"status": "success", "final_answer": "Sales are going up.", "visualization_recommendations": []}'''
    return "{}"

async def run_test():
    # Activate prophet explicitly for tests
    from app.services.prophet_service import prophet_service
    prophet_service.activate()
    
    with patch('app.utils.db.execute_async_query', side_effect=mock_execute_async_query), \
         patch('app.utils.llm.generate_gemini_response', side_effect=mock_generate_gemini_response), \
         patch('app.agents.query_agent.execute_async_query', side_effect=mock_execute_async_query), \
         patch('app.services.orchestrator.insert_document', new_callable=AsyncMock):
        
        from app.services.orchestrator import run_conversational_bi_pipeline
        summary = await run_conversational_bi_pipeline("Predict future sales", "test_db", "test_chat")
        print("Pipeline finished.")

if __name__ == "__main__":
    asyncio.run(run_test())
