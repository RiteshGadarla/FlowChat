from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Dict, Any

class VisualizationRecommendation(BaseModel):
    query_id: str
    graph_type: str
    reason: str

class ResponseModel(BaseModel):
    request_id: str
    final_answer: str
    visualization_recommendations: List[VisualizationRecommendation]
    created_at: datetime = Field(default_factory=datetime.utcnow)
