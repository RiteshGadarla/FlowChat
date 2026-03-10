from pydantic import BaseModel
from typing import List, Optional

class QueryRequestDesc(BaseModel):
    id: str
    description: str
    purpose: Optional[str] = None

class FuturePredictionSchema(BaseModel):
    requested: bool
    periods: int = 30
    time_unit: str = "days"

class IntentSchema(BaseModel):
    database: Optional[str] = None
    query_required: bool
    query_requests: List[QueryRequestDesc] = []
    tasks: List[str] = []
    reason: Optional[str] = None
    future_prediction: Optional[FuturePredictionSchema] = None
