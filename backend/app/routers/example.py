from fastapi import APIRouter

router = APIRouter(
    prefix="/example",
)

@router.get("/")
def read_example():
    return {"message": "Example route working"}
