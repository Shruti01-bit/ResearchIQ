
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import documents, websites, questions

app = FastAPI(
    title="ResearchIQ API",
    description="AI Research and Intelligence Copilot",
    version="1.0.0"
)

# CORS configuration
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

frontend_url = os.getenv("FRONTEND_URL")

if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
app.include_router(
    documents.router,
    prefix="/api/documents",
    tags=["Documents"]
)

app.include_router(
    websites.router,
    prefix="/api/websites",
    tags=["Websites"]
)

app.include_router(
    questions.router,
    prefix="/api/documents",
    tags=["RAG Questions"]
)


@app.get("/")
def home():
    return {
        "message": "Welcome to ResearchIQ",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
