import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import shop, spin, user, webhook

app = FastAPI(title="Ton Jackpot API", version="1.0.0")

cors_origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if cors_origins == ["*"] else cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user.router)
app.include_router(spin.router)
app.include_router(shop.router)
app.include_router(webhook.router)


@app.get("/health")
async def healthcheck() -> dict[str, str]:
    return {"status": "ok"}

