from pydantic import BaseModel
from typing import List, Dict, Any, Optional

class QueryResultModel(BaseModel):
    request_id: str
    query_id: str
    sql_query: str
    result_data: List[Dict[str, Any]]
    status: str
    error_message: Optional[str] = None
