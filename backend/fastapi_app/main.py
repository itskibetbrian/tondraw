import os

import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from prometheus_fastapi_instrumentator import Instrumentator
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from .extensions import limiter
from .routers import leaderboard, shop, spin, user, webhook

if os.getenv("SENTRY_DSN"):
    sentry_sdk.init(
        dsn=os.getenv("SENTRY_DSN"),
        traces_sample_rate=0.1,
        environment=os.getenv("ENV", "development"),
    )

app = FastAPI(title="Tondraw API", version="1.0.0")
app.state.limiter = limiter

cors_origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if cors_origins == ["*"] else cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SlowAPIMiddleware)


@app.exception_handler(RateLimitExceeded)
async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    retry_after = 1
    if hasattr(exc, "detail") and isinstance(exc.detail, str):
        retry_after = 1
    return JSONResponse(
        status_code=429,
        content={"error": "Too many requests", "retry_after": retry_after},
    )

app.include_router(user.router)
app.include_router(spin.router)
app.include_router(shop.router)
app.include_router(webhook.router)
app.include_router(leaderboard.router)
Instrumentator().instrument(app).expose(app, endpoint="/metrics")


@app.get("/health")
async def healthcheck() -> dict[str, str]:
    return {"status": "ok"}
