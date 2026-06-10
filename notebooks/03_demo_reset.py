# Databricks notebook source
# MAGIC %md ## REIQ Demo Reset

# COMMAND ----------
# MAGIC %pip install psycopg[binary]
# MAGIC dbutils.library.restartPython()

import os, psycopg
from databricks.sdk import WorkspaceClient

LAKEBASE_HOST = os.environ.get("LAKEBASE_HOST", "")

if LAKEBASE_HOST:
    w = WorkspaceClient()
    token = w.config.token
    conn = psycopg.connect(
        f"host={LAKEBASE_HOST} port=5432 dbname=reiq_app user=token password={token} sslmode=require"
    )
    conn.autocommit = True

    with conn.cursor() as cur:
        cur.execute("DELETE FROM export_log")
        cur.execute("DELETE FROM alert_notifications")
        cur.execute("DELETE FROM alert_subscriptions")
        cur.execute("DELETE FROM saved_views")
        # Re-seed demo users (don't delete user_profiles)
    conn.close()
    print("Lakebase state reset!")
else:
    print("LAKEBASE_HOST not set — skipping Lakebase reset")

print("Demo reset complete. Run the data generation job to regenerate synthetic data.")
