# Databricks notebook source
# MAGIC %pip install psycopg[binary]
# MAGIC dbutils.library.restartPython()

import os
import psycopg
from databricks.sdk import WorkspaceClient

# COMMAND ----------
# MAGIC %md ## Configuration

LAKEBASE_HOST = dbutils.widgets.get("lakebase_host") if dbutils.widgets.getAll().get("lakebase_host") else os.environ.get("LAKEBASE_HOST", "")
LAKEBASE_DB = "reiq_app"
LAKEBASE_PORT = 5432

if not LAKEBASE_HOST:
    raise ValueError("Set lakebase_host widget or LAKEBASE_HOST env var")

# COMMAND ----------
# MAGIC %md ## Connect to Lakebase

w = WorkspaceClient()
token = w.config.token  # or use credentials_provider

conn = psycopg.connect(
    f"host={LAKEBASE_HOST} port={LAKEBASE_PORT} dbname={LAKEBASE_DB} user=token password={token} sslmode=require"
)
conn.autocommit = True
print("Connected to Lakebase!")

# COMMAND ----------
# MAGIC %md ## Create Tables

DDL = """
CREATE TABLE IF NOT EXISTS user_profiles (
    id              TEXT PRIMARY KEY,
    agent_id        TEXT,
    agency_id       TEXT,
    display_name    TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'agent',
    default_filters JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_views (
    id           TEXT PRIMARY KEY,
    user_id      TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
    name         TEXT NOT NULL,
    page         TEXT NOT NULL,
    filters      JSONB NOT NULL DEFAULT '{}',
    is_default   BOOLEAN DEFAULT FALSE,
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_subscriptions (
    id           TEXT PRIMARY KEY,
    user_id      TEXT REFERENCES user_profiles(id) ON DELETE CASCADE,
    alert_type   TEXT NOT NULL,
    parameters   JSONB NOT NULL DEFAULT '{}',
    channel      TEXT NOT NULL DEFAULT 'in_app',
    is_active    BOOLEAN DEFAULT TRUE,
    last_fired_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_notifications (
    id              TEXT PRIMARY KEY,
    subscription_id TEXT REFERENCES alert_subscriptions(id),
    user_id         TEXT REFERENCES user_profiles(id),
    title           TEXT NOT NULL,
    body            TEXT NOT NULL,
    is_read         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS export_log (
    id          TEXT PRIMARY KEY,
    user_id     TEXT REFERENCES user_profiles(id),
    export_type TEXT NOT NULL,
    page        TEXT NOT NULL,
    filters     JSONB NOT NULL DEFAULT '{}',
    row_count   INT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);
"""

with conn.cursor() as cur:
    cur.execute(DDL)
print("Tables created successfully!")

# COMMAND ----------
# MAGIC %md ## Seed Demo Users

import uuid
from datetime import datetime

demo_users = [
    {
        "id": "demo-agent@reiq-demo.com",
        "agent_id": "demo-agent-001",
        "agency_id": "demo-agency-001",
        "display_name": "Sarah Johnson",
        "role": "agent",
    },
    {
        "id": "demo-agency@reiq-demo.com",
        "agent_id": None,
        "agency_id": "demo-agency-001",
        "display_name": "Paddington Property Group",
        "role": "agency_principal",
    },
    {
        "id": "demo-media@reiq-demo.com",
        "agent_id": None,
        "agency_id": None,
        "display_name": "Media User",
        "role": "media",
    },
]

with conn.cursor() as cur:
    for user in demo_users:
        cur.execute("""
            INSERT INTO user_profiles (id, agent_id, agency_id, display_name, role)
            VALUES (%(id)s, %(agent_id)s, %(agency_id)s, %(display_name)s, %(role)s)
            ON CONFLICT (id) DO UPDATE SET
                display_name = EXCLUDED.display_name,
                role = EXCLUDED.role,
                last_seen_at = NOW()
        """, user)
print("Demo users seeded!")

conn.close()
print("Setup complete!")
