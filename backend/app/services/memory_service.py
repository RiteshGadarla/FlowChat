from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class ChatMemory(BaseModel):
    history: List[Dict[str, str]] = []
    last_query_results: List[Dict[str, Any]] = []
    last_analysis_results: List[Dict[str, Any]] = []

memory_store: Dict[str, ChatMemory] = {}

def get_memory(chat_id: Optional[str]) -> ChatMemory:
    if not chat_id:
        return ChatMemory()  # Return ephemeral memory if no chat_id
    if chat_id not in memory_store:
        memory_store[chat_id] = ChatMemory()
    return memory_store[chat_id]
