import datetime
import uuid
from app.agents.intent_agent import process_intent
from app.agents.query_agent import process_queries
from app.agents.data_analyst_agent import process_analyses
from app.agents.summary_agent import synthesize_final_response
from app.utils.mongo import insert_document
from app.utils.logger import logger
from app.services.prophet_service import prophet_service
from app.services.memory_service import get_memory

async def run_conversational_bi_pipeline(user_query: str, database_name: str, chat_id: str = None) -> dict:
    # Generate unique request ID
    request_id = str(uuid.uuid4())
    logger.info(f"[{request_id}] Started BI Pipeline for query: '{user_query}'")
    
    memory = get_memory(chat_id)
    recent_history = memory.history[-2:] if memory.history else None
    
    # 1. Intent Agent
    logger.info(f"[{request_id}] Triggering Intent Agent...")
    intent_output = await process_intent(user_query, database_name, recent_history)
    
    # Save RequestModel to DB
    await insert_document("requests", {
        "_id": request_id,
        "user_query": user_query,
        "database_name": database_name,
        "intent_output": intent_output,
        "created_at": datetime.datetime.utcnow()
    })
    
    needs_context = intent_output.get("needs_context", False)
    use_previous_results = intent_output.get("use_previous_results", False)

    if not intent_output.get("query_required", False) and not use_previous_results:
        logger.info(f"[{request_id}] Query not required. Skipping to Summary Agent...")
        # Skip Query and Data Analyst, jump to Summary
        summary_response = await synthesize_final_response(
            tasks=intent_output.get("tasks", []),
            analysis_results=[],
            user_query=user_query,
            chat_history=memory.history if needs_context else None,
            data_samples=None
        )
        # Save ResponseModel to DB
        await insert_document("responses", {
            "request_id": request_id, 
            "final_answer": summary_response.get("final_answer"),
            "visualization_recommendations": summary_response.get("visualization_recommendations", []),
            "created_at": datetime.datetime.utcnow()
        })
        logger.info(f"[{request_id}] Pipeline completed successfully.")
        
        memory.history.append({"role": "user", "content": user_query})
        memory.history.append({"role": "assistant", "content": summary_response.get("final_answer", "")})
        
        return summary_response

    if use_previous_results and memory.last_analysis_results:
        logger.info(f"[{request_id}] Using previous results instead of querying...")
        query_results = memory.last_query_results
        analysis_results = memory.last_analysis_results
    else:
        # 2. Query Agent
        logger.info(f"[{request_id}] Triggering Query Agent with batched generation...")
        query_results = await process_queries(intent_output["query_requests"], database_name)
        
        # Save QueryResultModel to DB
        for res in query_results:
            await insert_document("query_results", {
                "request_id": request_id,
                "query_id": res["query_id"],
                "sql_query": res.get("sql_query", ""),
                "result_data": res.get("result_data", []),
                "status": res["status"],
                "error_message": res.get("error_message")
            })

        # 2.5 Prophet Prediction
        future_pred_config = intent_output.get("future_prediction") or {}
        if future_pred_config.get("requested"):
            periods = future_pred_config.get("periods", 30)
            time_unit = future_pred_config.get("time_unit", "days")
            logger.info(f"[{request_id}] Running Prophet prediction for {periods} {time_unit}...")
            
            for res in query_results:
                data_payload = res.get("result_data") or []
                if data_payload:
                    preds = prophet_service.run_prediction(data_payload, periods, time_unit)
                    if preds:
                        # Store in query results so visualization and data analyst can use it
                        res["result_data_with_predictions"] = data_payload + preds
                        res["future_predictions_isolated"] = preds

        # 3. Data Analyst Agent
        logger.info(f"[{request_id}] Triggering Data Analyst Agent to process {len(query_results)} result sets...")
        analysis_results = await process_analyses(query_results)
        
        # Inject predictions back into analysis results for Summary Agent
        query_map = {res["query_id"]: res for res in query_results}
        for analysis in analysis_results:
            q_id = analysis["query_id"]
            if q_id in query_map and "future_predictions_isolated" in query_map[q_id]:
                analysis["future_predictions"] = query_map[q_id]["future_predictions_isolated"]

        # Save AnalysisModel to DB
        for analysis in analysis_results:
            await insert_document("analyses", {
                "request_id": request_id,
                "query_id": analysis["query_id"],
                "analysis_summary": analysis["analysis_summary"],
                "insights": analysis["insights"]
            })
            
        memory.last_query_results = query_results
        memory.last_analysis_results = analysis_results



    # 4. Summary Agent
    data_samples = {}
    if query_results:
        for res in query_results:
            q_id = res.get("query_id")
            data = res.get("result_data_with_predictions") or res.get("result_data") or []
            if data:
                data_samples[q_id] = data[:3]
                
    logger.info(f"[{request_id}] Triggering Summary Agent to synthesize final overview...")
    summary_response = await synthesize_final_response(
        tasks=intent_output.get("tasks", []),
        analysis_results=analysis_results,
        user_query=user_query,
        chat_history=memory.history if needs_context else None,
        data_samples=data_samples
    )
    
    # Inject data into visualization recommendations
    vis_recs = summary_response.get("visualization_recommendations", [])
    if vis_recs:
        query_map = {res["query_id"]: res for res in query_results}
        for rec in vis_recs:
            q_id = rec.get("query_id")
            if q_id and q_id in query_map:
                res = query_map[q_id]
                data_payload = res.get("result_data_with_predictions") or res.get("result_data") or []
                rec["data"] = data_payload
    
    # Save ResponseModel to DB
    await insert_document("responses", {
        "request_id": request_id, 
        "final_answer": summary_response.get("final_answer"),
        "visualization_recommendations": vis_recs,
        "created_at": datetime.datetime.utcnow()
    })

    memory.history.append({"role": "user", "content": user_query})
    memory.history.append({"role": "assistant", "content": summary_response.get("final_answer", "")})

    logger.info(f"[{request_id}] Pipeline completed successfully.")
    return summary_response
