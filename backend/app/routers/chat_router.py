from fastapi import APIRouter, HTTPException, Header
from typing import Optional
from app.schemas.chat_schema import ChatQueryRequest, SaveChatRequest
from app.services.chat_service import save_chat, get_history, get_chat
from app.services.orchestrator import run_conversational_bi_pipeline
from app.utils.jwt_handler import verify_token
from app.utils.logger import logger

router = APIRouter()


def _get_user_id(authorization: Optional[str]) -> str:
    """Extracts and validates user_id from Bearer token."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    token = authorization.split(" ", 1)[1]
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user_id


@router.post("/query")
async def query_chat(payload: ChatQueryRequest, authorization: Optional[str] = Header(None)):
    user_id = _get_user_id(authorization)
    try:
        response = await run_conversational_bi_pipeline(payload.query, payload.dataset, payload.chat_id)
        return {"response": response.get("final_answer", ""), "charts": response.get("visualization_recommendations", [])}
    except Exception as e:
        logger.error(f"Error in /chat/query: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def chat_history(authorization: Optional[str] = Header(None)):
    user_id = _get_user_id(authorization)
    chats = await get_history(user_id)
    return {"chats": chats}


@router.get("/{chat_id}")
async def get_single_chat(chat_id: str, authorization: Optional[str] = Header(None)):
    user_id = _get_user_id(authorization)
    chat = await get_chat(chat_id, user_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/save")
async def save_chat_endpoint(payload: SaveChatRequest, authorization: Optional[str] = Header(None)):
    user_id = _get_user_id(authorization)
    messages = [m.dict() for m in payload.messages]
    result = await save_chat(user_id, payload.chat_id, payload.title, payload.dataset, messages)
    return result
