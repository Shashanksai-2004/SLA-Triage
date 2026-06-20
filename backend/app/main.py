"""
FastAPI application entry point.
Configures middleware, routers, startup/shutdown events, and health check.
"""

import time
from contextlib import asynccontextmanager
from typing import Any, Dict

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import analytics, predict, tickets
from app.core.config import settings
from app.core.database import check_db_connection, create_all_tables
from app.core.logger import setup_logger

logger = setup_logger(__name__)


# ─── Lifespan ────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle handler."""
    logger.info("Starting %s v%s [%s]", settings.APP_NAME, settings.APP_VERSION, settings.APP_ENV)

    # ── Database (non-fatal — server runs in ML-only mode if DB is absent) ──
    try:
        create_all_tables()
        db_ok = check_db_connection()
        if db_ok:
            logger.info("Database connection: OK")
        else:
            logger.warning("Database connection: FAILED — running without DB")
    except Exception as exc:
        logger.warning(
            "Database unavailable at startup (%s). "
            "Set NEON_DATABASE_URL in .env to enable persistence. "
            "ML /predict endpoint will still work.",
            exc.__class__.__name__,
        )

    yield  # Application is running

    logger.info("Shutting down %s", settings.APP_NAME)


# ─── Application Instance ─────────────────────────────────────────────────────

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Intelligent SLA breach prediction, resolution time estimation, "
        "and ticket categorization for IT/SaaS support teams."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)


# ─── Middleware ───────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_timing_middleware(request: Request, call_next) -> Response:
    """Log every request with its method, path, status, and duration."""
    start = time.monotonic()
    response: Response = await call_next(request)
    duration_ms = (time.monotonic() - start) * 1000
    logger.info(
        "%s %s → %s in %.2fms",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
    )
    response.headers["X-Process-Time-Ms"] = str(round(duration_ms, 2))
    return response


# ─── Routers ─────────────────────────────────────────────────────────────────

API_PREFIX = settings.API_V1_PREFIX

app.include_router(predict.router, prefix=API_PREFIX)
app.include_router(tickets.router, prefix=API_PREFIX)
app.include_router(analytics.router, prefix=API_PREFIX)


# ─── Health Check ─────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"], summary="Service liveness probe")
def health_check() -> Dict[str, Any]:
    """
    Simple liveness check used by Render health monitoring.
    Returns service status and database connectivity.
    """
    db_ok = check_db_connection()
    return {
        "status": "healthy" if db_ok else "degraded",
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "database": "connected" if db_ok else "disconnected",
    }


@app.get("/", tags=["Root"], include_in_schema=False)
def root() -> Dict[str, str]:
    """Redirect info for root path."""
    return {
        "message": f"{settings.APP_NAME} is running.",
        "docs": "/docs",
        "health": "/health",
    }


# ─── Exception Handlers ───────────────────────────────────────────────────────

@app.exception_handler(404)
async def not_found_handler(request: Request, exc) -> JSONResponse:
    return JSONResponse(
        status_code=404,
        content={"detail": f"Endpoint '{request.url.path}' not found.", "status": 404},
    )


@app.exception_handler(500)
async def internal_error_handler(request: Request, exc) -> JSONResponse:
    logger.error("Unhandled server error on %s: %s", request.url.path, exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again later.", "status": 500},
    )
