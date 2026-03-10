from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class MessageModel(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: str


class ChatModel(BaseModel):
    id: str
    user_id: str
    title: str
    dataset: str
    messages: List[MessageModel] = []
    created_at: datetime = datetime.utcnow()
