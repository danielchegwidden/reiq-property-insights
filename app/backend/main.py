from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.routers import market, agent, agency, purchaser, finance, appraisals, media, profile

app = FastAPI(title="REIQ Property Insights API", version="1.0.0")

# API routers
app.include_router(market.router, prefix="/api/market", tags=["market"])
app.include_router(agent.router, prefix="/api/agent", tags=["agent"])
app.include_router(agency.router, prefix="/api/agency", tags=["agency"])
app.include_router(purchaser.router, prefix="/api/purchaser", tags=["purchaser"])
app.include_router(finance.router, prefix="/api/finance", tags=["finance"])
app.include_router(appraisals.router, prefix="/api/appraisals", tags=["appraisals"])
app.include_router(media.router, prefix="/api/media", tags=["media"])
app.include_router(profile.router, prefix="/api/profile", tags=["profile"])

# Serve React SPA
FRONTEND_DIR = Path(__file__).parent.parent / "frontend" / "dist"

if FRONTEND_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIR / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        return FileResponse(str(FRONTEND_DIR / "index.html"))
