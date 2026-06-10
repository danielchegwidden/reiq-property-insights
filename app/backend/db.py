import os
from contextlib import asynccontextmanager
from typing import AsyncGenerator, Optional

import psycopg
from databricks.sdk import WorkspaceClient
from backend.config import get_settings

_pool: Optional[psycopg.AsyncConnection] = None


def _get_oauth_token() -> str:
    """Get a fresh OAuth token from the Databricks SDK for Lakebase auth."""
    w = WorkspaceClient()
    # Use the SDK's token provider — works in both deployed app and local dev
    credentials = w.config.authenticate()
    return credentials.get("Authorization", "").replace("Bearer ", "")


async def get_pool() -> Optional[psycopg.AsyncConnection]:
    global _pool
    if _pool is None:
        settings = get_settings()
        if not settings.lakebase_host:
            return None  # Lakebase not configured — profile features disabled
        token = _get_oauth_token()
        conninfo = (
            f"host={settings.lakebase_host} "
            f"port={settings.lakebase_port} "
            f"dbname={settings.lakebase_database} "
            f"user=token "
            f"password={token} "
            f"sslmode=require"
        )
        _pool = await psycopg.AsyncConnection.connect(conninfo, autocommit=True)
    return _pool


@asynccontextmanager
async def get_db() -> AsyncGenerator[Optional[psycopg.AsyncConnection], None]:
    conn = await get_pool()
    if conn is None:
        yield None
        return
    yield conn
