from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import reports, health

app = FastAPI(
    title="CityVoice API",
    description="Plateforme civique de signalement urbain — Lomé, Togo",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://cityvoice.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
