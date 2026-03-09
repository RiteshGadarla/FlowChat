import contextlib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import example, query_router
from app.utils.logger import logger

@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing Conversational BI Backend...")
    yield
    logger.info("Shutting down Conversational BI Backend...")

app = FastAPI(title="Conversational BI API", lifespan=lifespan)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(example.router)
app.include_router(query_router.router, prefix="/api")
@app.get("/")
def read_root():
    return {"message": "Backend is running"}
