"""SpendFlow FastAPI application combining REST API and mounted MCP Streamable HTTP server."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.mcp_server import create_mcp_asgi_app, mcp_server
from app.routers import analytics, auth, budgets, requests
from app.seed import seed_database

settings = get_settings()
mcp_asgi_app = create_mcp_asgi_app(streamable_http_path=settings.mcp_path)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema, seed demo data, and run MCP session manager."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

    async with mcp_server.session_manager.run():
        yield


app = FastAPI(
    title="SpendFlow API",
    description="Smart Purchase Approval & Spend Management Platform with Claude MCP Integration",
    version="1.0.0",
    lifespan=lifespan,
)

cors_kwargs = {
    "allow_origins": settings.cors_origin_list,
    "allow_credentials": False if "*" in settings.cors_origin_list else True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
    "expose_headers": ["Mcp-Session-Id"],
}
if settings.cors_origin_regex.strip():
    cors_kwargs["allow_origin_regex"] = settings.cors_origin_regex.strip()

app.add_middleware(CORSMiddleware, **cors_kwargs)

app.include_router(auth.router)
app.include_router(requests.router)
app.include_router(budgets.router)
app.include_router(analytics.router)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "SpendFlow Backend",
        "mcp_endpoint": settings.mcp_path,
        "mcp_transport": "streamable-http",
    }


@app.get("/", tags=["Health"])
def root():
    return {
        "name": "SpendFlow",
        "tagline": "Smarter Spending. Faster Approvals.",
        "docs": "/docs",
        "health": "/health",
        "mcp_endpoint": settings.mcp_path,
    }


# Mount the Streamable HTTP MCP server at root after explicit REST routes so `/mcp` works directly without redirects.
app.mount("/", mcp_asgi_app)
