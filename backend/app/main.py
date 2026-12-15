
from fastapi import FastAPI
from app.routes import documents, websites
from app.routes import questions

app = FastAPI(
    title="ResearchIQ API",
    description="AI Research and Intelligence Copilot",
    version="1.0.0"
)

# PDF Upload API
app.include_router(
    documents.router,
    prefix="/api/documents",
    tags=["Documents"]
)

# Website Scraping API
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
    return {
        "status": "healthy"
    }
