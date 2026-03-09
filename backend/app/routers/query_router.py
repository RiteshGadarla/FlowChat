from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.orchestrator import run_conversational_bi_pipeline
from app.utils.logger import logger

router = APIRouter()

class QueryRequestInput(BaseModel):
    user_query: str
    database_name: str

@router.post("/query", response_model=dict)
async def analyze_query(payload: QueryRequestInput):
    try:
        response = await run_conversational_bi_pipeline(payload.user_query, payload.database_name)
        return response
    except Exception as e:
        logger.error(f"Error evaluating query: {e}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
