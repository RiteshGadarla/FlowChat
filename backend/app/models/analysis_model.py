from pydantic import BaseModel
from typing import List

class AnalysisModel(BaseModel):
    request_id: str
    query_id: str
    analysis_summary: str
    insights: List[str]
