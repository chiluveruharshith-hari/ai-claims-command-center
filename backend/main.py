"""
AI Claims Command Center - FastAPI Backend
Main application entry point.

Startup:
  cd backend
  python main.py
  OR
  uvicorn main:app --reload --port 8000
"""

import os
import sys
import time

# Load .env if present
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

sys.path.insert(0, os.path.dirname(__file__))

from services.preprocessing import load_artifacts
from routes import claims as claims_router_module
from routes import dashboard as dashboard_router_module

app = FastAPI(
    title="AI Claims Command Center",
    description="AI-Powered Claims Triage & Settlement Support API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup_event():
    print("=" * 60)
    print("AI Claims Command Center - Starting up...")
    print("Loading model and data (train if needed, ~10s first run)...")
    t0 = time.time()
    model, encoders, df, metrics = load_artifacts()
    elapsed = time.time() - t0
    print(f"Model loaded in {elapsed:.1f}s | {len(df)} claims | Accuracy: {metrics['accuracy']}")
    print("=" * 60)

    # Inject df into routers
    claims_router_module.init_router(df)
    dashboard_router_module.init_router(df, metrics)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "AI Claims Command Center"}


# Include routers
app.include_router(claims_router_module.router, prefix="/api")
app.include_router(dashboard_router_module.router, prefix="/api")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
