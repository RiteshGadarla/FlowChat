from pydantic import BaseModel
from typing import List, Optional

class QueryRequestDesc(BaseModel):
    id: str
    description: str

class IntentSchema(BaseModel):
    database: Optional[str] = None
    query_required: bool
    query_requests: List[QueryRequestDesc] = []
    tasks: List[str] = []
