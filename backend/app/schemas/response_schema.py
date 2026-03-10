from pydantic import BaseModel
from typing import List

class VisualizationRecommendationSchema(BaseModel):
    query_id: str
    chartType: str
    title: str | None = None
    reason: str
    xKey: str | None = None
    yKey: str | None = None
    nameKey: str | None = None
    value: str | None = None
    data: List[dict] | None = None

class ResponseSchema(BaseModel):
    final_answer: str
    visualization_recommendations: List[VisualizationRecommendationSchema]
