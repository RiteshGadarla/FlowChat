from fastapi import APIRouter, HTTPException
from app.schemas.auth_schema import LoginRequest, LoginResponse
from app.services.auth_service import login_user

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(payload: LoginRequest):
    result = await login_user(payload.username, payload.password)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return LoginResponse(
        access_token=result["access_token"],
        username=result["username"],
        allowed_datasets=result["allowed_datasets"],
    )
