from pydantic import BaseModel
from typing import List, Optional


class MessagePayload(BaseModel):
    role: str
    content: str
    timestamp: str


class ChatQueryRequest(BaseModel):
    dataset: str
    query: str
    chat_id: Optional[str] = None


class SaveChatRequest(BaseModel):
    chat_id: str
    title: str
    dataset: str
    messages: List[MessagePayload]


class ChatSummary(BaseModel):
    id: str
    title: str
    dataset: str
    created_at: str
