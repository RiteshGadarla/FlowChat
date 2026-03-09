from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any

class RequestModel(BaseModel):
    id: str = Field(..., alias="_id")
    user_query: str
    database_name: str
    intent_output: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
