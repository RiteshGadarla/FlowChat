from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class UserModel(BaseModel):
    id: str
    username: str
    password_hash: str
    allowed_datasets: List[str] = []
    created_at: datetime = datetime.utcnow()
