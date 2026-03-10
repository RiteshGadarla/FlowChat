import datetime
import uuid
from app.agents.intent_agent import process_intent
from app.agents.query_agent import process_queries
from app.agents.data_analyst_agent import process_analyses
from app.agents.summary_agent import synthesize_final_response
from app.utils.mongo import insert_document
from app.utils.logger import logger
from app.services.prophet_service import prophet_service

async def run_conversational_bi_pipeline(user_query: str, database_name: str) -> dict:
    # Generate unique request ID
    request_id = str(uuid.uuid4())
    logger.info(f"[{request_id}] Started BI Pipeline for query: '{user_query}'")
    
    # 1. Intent Agent
    logger.info(f"[{request_id}] Triggering Intent Agent...")
    intent_output = await process_intent(user_query, database_name)
    
    # Save RequestModel to DB
    await insert_document("requests", {
        "_id": request_id,
        "user_query": user_query,
        "database_name": database_name,
        "intent_output": intent_output,
        "created_at": datetime.datetime.utcnow()
    })
    
    if not intent_output.get("query_required", False):
        logger.info(f"[{request_id}] Query not required. Skipping to Summary Agent...")
        # Skip Query and Data Analyst, jump to Summary
        summary_response = await synthesize_final_response(
            tasks=intent_output.get("tasks", []),
            analysis_results=[],
            user_query=user_query
        )
        # Save ResponseModel to DB
        await insert_document("responses", {
            "request_id": request_id, 
            "final_answer": summary_response.get("final_answer"),
            "visualization_recommendations": summary_response.get("visualization_recommendations", []),
            "created_at": datetime.datetime.utcnow()
        })
        logger.info(f"[{request_id}] Pipeline completed successfully.")
        return summary_response

    # 2. Query Agent
    logger.info(f"[{request_id}] Triggering Query Agent with batched generation...")
    query_results = await process_queries(intent_output["query_requests"], database_name)
    
    # Save QueryResultModel to DB
    for res in query_results:
        await insert_document("query_results", {
            "request_id": request_id,
            "query_id": res["query_id"],
            "sql_query_raw": res.get("sql_query_raw", ""),
            "sql_query_aggregated": res.get("sql_query_aggregated", ""),
            "result_data_raw": res.get("result_data_raw", []),
            "result_data_aggregated": res.get("result_data_aggregated", []),
            "status": res["status"],
            "error_message": res.get("error_message")
        })

    # 3. Data Analyst Agent
    logger.info(f"[{request_id}] Triggering Data Analyst Agent to process {len(query_results)} result sets...")
    analysis_results = await process_analyses(query_results)
    
    # Save AnalysisModel to DB
    for analysis in analysis_results:
        await insert_document("analyses", {
            "request_id": request_id,
            "query_id": analysis["query_id"],
            "analysis_summary": analysis["analysis_summary"],
            "insights": analysis["insights"]
        })

    # 3.5 Prophet Prediction
    future_pred_config = intent_output.get("future_prediction") or {}
    if future_pred_config.get("requested"):
        periods = future_pred_config.get("periods", 30)
        time_unit = future_pred_config.get("time_unit", "days")
        logger.info(f"[{request_id}] Running Prophet prediction for {periods} {time_unit}...")
        
        query_map = {res["query_id"]: res for res in query_results}
        
        for analysis in analysis_results:
            q_id = analysis["query_id"]
            if q_id in query_map:
                res = query_map[q_id]
                data_payload = res.get("result_data") or res.get("result_data_aggregated") or res.get("result_data_raw") or []
                if data_payload:
                    preds = prophet_service.run_prediction(data_payload, periods, time_unit)
                    if preds:
                        # Add predictions to analysis for summary agent context
                        analysis["future_predictions"] = preds
                        
                        # Store in query_map so visualization can use it
                        res["result_data_with_predictions"] = data_payload + preds

    # 4. Summary Agent
    logger.info(f"[{request_id}] Triggering Summary Agent to synthesize final overview...")
    summary_response = await synthesize_final_response(
        tasks=intent_output.get("tasks", []),
        analysis_results=analysis_results,
        user_query=user_query
    )
    
    # Inject data into visualization recommendations
    vis_recs = summary_response.get("visualization_recommendations", [])
    if vis_recs:
        query_map = {res["query_id"]: res for res in query_results}
        for rec in vis_recs:
            q_id = rec.get("query_id")
            if q_id and q_id in query_map:
                res = query_map[q_id]
                # Extract data, prioritizing combined predicted data if available
                data_payload = res.get("result_data_with_predictions") or res.get("result_data") or res.get("result_data_aggregated") or res.get("result_data_raw") or []
                rec["data"] = data_payload
    
    # Save ResponseModel to DB
    await insert_document("responses", {
        "request_id": request_id, 
        "final_answer": summary_response.get("final_answer"),
        "visualization_recommendations": vis_recs,
        "created_at": datetime.datetime.utcnow()
    })

    logger.info(f"[{request_id}] Pipeline completed successfully.")
    return summary_response
