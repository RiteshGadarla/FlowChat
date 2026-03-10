import contextlib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import example, query_routes
from app.routers.auth_router import router as auth_router
from app.routers.chat_router import router as chat_router
from app.routers.dataset_routes import router as dataset_router
from app.utils.logger import logger
from app.core.database import Base, engine
from app.models.dataset_model import Dataset


@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing FlowChat Conversational BI Backend...")
    Base.metadata.create_all(bind=engine)
    yield
    logger.info("Shutting down FlowChat Conversational BI Backend...")


app = FastAPI(title="FlowChat Conversational BI API", lifespan=lifespan)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(example.router)
app.include_router(query_routes.router)
app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(chat_router, prefix="/chat", tags=["chat"])
app.include_router(dataset_router, tags=["datasets"])


@app.get("/")
def read_root():
    return {"message": "FlowChat Backend is running"}
