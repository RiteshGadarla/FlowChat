from pydantic import BaseModel
from typing import List

class VisualizationRecommendationSchema(BaseModel):
    query_id: str
    graph_type: str
    reason: str

class ResponseSchema(BaseModel):
    final_answer: str
    visualization_recommendations: List[VisualizationRecommendationSchema]
