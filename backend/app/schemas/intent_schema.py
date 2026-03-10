from pydantic import BaseModel
from typing import List, Optional

class QueryRequestDesc(BaseModel):
    id: str
    description: str
    purpose: Optional[str] = None

class FuturePredictionSchema(BaseModel):
    requested: bool
    periods: Optional[int] = 30
    time_unit: Optional[str] = "days"

class IntentSchema(BaseModel):
    database: Optional[str] = None
    query_required: bool
    needs_context: bool = False
    use_previous_results: bool = False
    query_requests: List[QueryRequestDesc] = []
    tasks: List[str] = []
    reason: Optional[str] = None
    future_prediction: Optional[FuturePredictionSchema] = None
