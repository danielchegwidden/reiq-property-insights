import json
import uuid
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel
from typing import Optional, Any

from backend.db import get_db

router = APIRouter()

# ---------------------------------------------------------------------------
# Schema bootstrap helpers
# ---------------------------------------------------------------------------

_DDL = """
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id     TEXT PRIMARY KEY,
    display_name TEXT,
    preferences JSONB DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_views (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    name        TEXT NOT NULL,
    config      JSONB NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
"""


async def _ensure_schema(conn) -> None:
    """Idempotently create Lakebase tables on first use."""
    for statement in _DDL.strip().split(";"):
        stmt = statement.strip()
        if stmt:
            await conn.execute(stmt)


# ---------------------------------------------------------------------------
# Request/response models
# ---------------------------------------------------------------------------

class SavedViewCreate(BaseModel):
    name: str
    config: dict[str, Any] = {}


# ---------------------------------------------------------------------------
# Helper to extract user identity
# ---------------------------------------------------------------------------

def _get_user_id(x_forwarded_user: Optional[str] = None) -> str:
    """
    In a deployed Databricks App, the platform injects X-Forwarded-User
    with the authenticated user's email. Fall back to 'demo-user' locally.
    """
    return x_forwarded_user or "demo-user"


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/me")
async def get_profile(
    x_forwarded_user: Optional[str] = Header(None),
):
    """Upsert and return the current user's profile."""
    user_id = _get_user_id(x_forwarded_user)

    async with get_db() as conn:
        if conn is None:
            # Lakebase not configured — return sensible defaults
            return {
                "user_id": user_id,
                "display_name": user_id,
                "preferences": {},
                "lakebase_available": False,
            }

        await _ensure_schema(conn)

        await conn.execute(
            """
            INSERT INTO user_profiles (user_id, display_name)
            VALUES (%s, %s)
            ON CONFLICT (user_id) DO UPDATE
                SET updated_at = NOW()
            """,
            (user_id, user_id),
        )

        async with conn.cursor() as cur:
            await cur.execute(
                "SELECT user_id, display_name, preferences FROM user_profiles WHERE user_id = %s",
                (user_id,),
            )
            row = await cur.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Profile not found")

    return {
        "user_id": row[0],
        "display_name": row[1],
        "preferences": row[2] or {},
        "lakebase_available": True,
    }


@router.get("/views")
async def list_saved_views(
    x_forwarded_user: Optional[str] = Header(None),
):
    """List the current user's saved dashboard views."""
    user_id = _get_user_id(x_forwarded_user)

    async with get_db() as conn:
        if conn is None:
            return {"views": []}

        await _ensure_schema(conn)

        async with conn.cursor() as cur:
            await cur.execute(
                "SELECT id, name, config, created_at FROM saved_views WHERE user_id = %s ORDER BY created_at DESC",
                (user_id,),
            )
            rows = await cur.fetchall()

    return {
        "views": [
            {"id": r[0], "name": r[1], "config": r[2] or {}, "created_at": r[3].isoformat() if r[3] else None}
            for r in rows
        ]
    }


@router.post("/views", status_code=201)
async def create_saved_view(
    body: SavedViewCreate,
    x_forwarded_user: Optional[str] = Header(None),
):
    """Create a new saved view for the current user."""
    user_id = _get_user_id(x_forwarded_user)

    async with get_db() as conn:
        if conn is None:
            return {"id": str(uuid.uuid4()), "name": body.name, "config": body.config, "lakebase_available": False}

        await _ensure_schema(conn)

        view_id = str(uuid.uuid4())
        await conn.execute(
            "INSERT INTO saved_views (id, user_id, name, config) VALUES (%s, %s, %s, %s)",
            (view_id, user_id, body.name, json.dumps(body.config)),
        )

    return {"id": view_id, "name": body.name, "config": body.config}


@router.delete("/views/{view_id}", status_code=204)
async def delete_saved_view(
    view_id: str,
    x_forwarded_user: Optional[str] = Header(None),
):
    """Delete a saved view — only the owning user may delete."""
    user_id = _get_user_id(x_forwarded_user)

    async with get_db() as conn:
        if conn is None:
            return  # No-op when Lakebase is not configured

        await _ensure_schema(conn)

        async with conn.cursor() as cur:
            await cur.execute(
                "DELETE FROM saved_views WHERE id = %s AND user_id = %s",
                (view_id, user_id),
            )
            deleted = cur.rowcount

    if not deleted:
        raise HTTPException(status_code=404, detail="View not found or not owned by this user")
