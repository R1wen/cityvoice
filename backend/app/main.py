import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

from app.routes import health, ia_routes, signalements_routes, agents_routes
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

_frontend_url = os.getenv("FRONTEND_URL", "https://cityvoice.vercel.app")

app = FastAPI(
    title="CityVoice API",
    description="Plateforme civique de signalement urbain — Lomé, Togo",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        _frontend_url,
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(ia_routes.router, prefix="/api/ia", tags=["ia"])
app.include_router(signalements_routes.router,
                   prefix="/api", tags=["signalements"])
app.include_router(agents_routes.router, prefix="/api", tags=["agents"])


@app.get("/", tags=["root"])
async def root():
    return {"status": "CityVoice API v1.0", "city": "Lomé, Togo"}
