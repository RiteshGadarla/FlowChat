from pydantic import BaseModel
from typing import List

class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    allowed_datasets: List[str] = []
