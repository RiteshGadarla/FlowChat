import uuid
from datetime import datetime
from app.utils.mongo import get_document, get_documents, insert_document, update_document
from app.utils.logger import logger


async def save_chat(user_id: str, chat_id: str, title: str, dataset: str, messages: list) -> dict:
    """Upserts a chat document for the given user."""
    existing = await get_document("chats", {"_id": chat_id, "user_id": user_id})
    chat_doc = {
        "_id": chat_id,
        "user_id": user_id,
        "title": title,
        "dataset": dataset,
        "messages": messages,
        "created_at": existing["created_at"] if existing else datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    if existing:
        await update_document("chats", {"_id": chat_id}, {
            "title": title,
            "messages": messages,
            "updated_at": datetime.utcnow(),
        })
    else:
        await insert_document("chats", chat_doc)
    return {"id": chat_id, "title": title}


async def get_history(user_id: str) -> list:
    """Returns summary list of user chats (most recent first)."""
    chats = await get_documents("chats", {"user_id": user_id})
    result = []
    for c in chats:
        result.append({
            "id": str(c["_id"]),
            "title": c.get("title", "Untitled"),
            "dataset": c.get("dataset", ""),
            "created_at": c.get("created_at", datetime.utcnow()).isoformat() if isinstance(c.get("created_at"), datetime) else str(c.get("created_at", "")),
        })
    # Sort newest first
    result.sort(key=lambda x: x["created_at"], reverse=True)
    return result


async def get_chat(chat_id: str, user_id: str) -> dict | None:
    """Returns a full chat document."""
    chat = await get_document("chats", {"_id": chat_id, "user_id": user_id})
    if not chat:
        return None
    return {
        "id": str(chat["_id"]),
        "title": chat.get("title", "Untitled"),
        "dataset": chat.get("dataset", ""),
        "messages": chat.get("messages", []),
        "created_at": chat.get("created_at", datetime.utcnow()).isoformat() if isinstance(chat.get("created_at"), datetime) else str(chat.get("created_at", "")),
    }
