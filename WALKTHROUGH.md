# REIQ Property Insights — Walkthrough

## What Is This?

REIQ Property Insights is a full-stack analytics portal built on Databricks, designed for the Real Estate Institute of Queensland (REIQ). It turns REIQ's unique form data into commercial analytics for Queensland real estate agents, agencies, and media.

**Why is it unique?** REIQ holds both the initial listing price AND the final sale/rental price from the same form — something no other Queensland data provider (CoreLogic, PropTrack, Domain) has. This enables genuine price delta analysis: the difference between what a property was listed for versus what it actually sold for.

The app is deployed as a Databricks App using DABs (Databricks Asset Bundles) and uses Lakebase (managed PostgreSQL) for operational state alongside Delta Lake for analytics.

---

## Architecture Overview

```
                    ┌─────────────────────────────────────────────────────┐
                    │              REIQ Property Insights                   │
                    │                  Databricks App                       │
                    │                                                       │
                    │   React (Vite + Tailwind)   FastAPI (Python)         │
                    │   ─────────────────────── → ─────────────────────── │
                    │   Dashboard                  /api/market/*           │
                    │   Market Insights            /api/agent/*            │
                    │   Agent Benchmark            /api/agency/*           │
                    │   Agency Benchmark           /api/purchaser/*        │
                    │   Buyer Origins              /api/finance/*          │
                    │   Finance Analytics          /api/appraisals/*       │
                    │   Rental Appraisals          /api/media/*            │
                    │   Media Portal               /api/profile/*          │
                    └──────────┬──────────────────────────┬───────────────┘
                               │ SQL Warehouse              │ psycopg3
                               ▼                            ▼
              ┌─────────────────────────┐    ┌─────────────────────────┐
              │     Unity Catalog       │    │       Lakebase          │
              │   (Delta Lake / DLT)    │    │  (PostgreSQL)           │
              │                         │    │                         │
              │  Bronze (source tables) │    │  user_profiles          │
              │  Silver (enriched)      │    │  saved_views            │
              │  Gold (aggregates)      │    │  alert_subscriptions    │
              └─────────────────────────┘    └─────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| App runtime | Databricks Apps (serverless) |
| Deployment | DABs (Databricks Asset Bundles) |
| Backend | FastAPI + Uvicorn (Python 3.11) |
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS (REIQ brand colours) |
| Charts | Recharts |
| State | Zustand + TanStack React Query |
| Analytics store | Delta Lake via DLT pipelines (Bronze/Silver/Gold) |
| Operational store | Lakebase (managed PostgreSQL) |
| Auth | Databricks App SSO (Okta) |

---

## Project Structure

```
reiq-property-insights/
├── databricks.yml                 # DABs root config — variables, targets, includes
│
├── app/                           # Databricks App source (uploaded to workspace)
│   ├── app.yaml                   # App startup command + env vars (gitignored)
│   ├── app.yaml.example           # Template (committed)
│   ├── requirements.txt           # Python deps: FastAPI, psycopg, databricks-sdk
│   ├── backend/                   # FastAPI application
│   │   ├── main.py                # Router mounts + SPA fallback
│   │   ├── config.py              # Settings from env vars
│   │   ├── db.py                  # Lakebase async connection pool
│   │   ├── sql_service.py         # Databricks SQL connector for Unity Catalog
│   │   └── routers/               # One file per API domain
│   │       ├── market.py          # /api/market/* — price delta, TOM, summary
│   │       ├── agent.py           # /api/agent/* — personal metrics + benchmark
│   │       ├── agency.py          # /api/agency/* — agency metrics + benchmark
│   │       ├── purchaser.py       # /api/purchaser/* — buyer origin analytics
│   │       ├── finance.py         # /api/finance/* — finance share trends
│   │       ├── appraisals.py      # /api/appraisals/* — appraisal volumes
│   │       ├── media.py           # /api/media/* — PII-free aggregates + CSV
│   │       └── profile.py         # /api/profile/* — Lakebase CRUD
│   └── frontend/                  # React application
│       ├── src/
│       │   ├── pages/             # 9 pages (Dashboard, MarketInsights, ...)
│       │   ├── components/        # Reusable charts + UI components
│       │   ├── store/             # Zustand: filters.ts, persona.ts
│       │   ├── api/client.ts      # Typed fetch wrappers
│       │   └── types/index.ts     # TypeScript interfaces
│       └── dist/                  # Built output (gitignored, synced by DABs)
│
├── resources/                     # DABs resource YAMLs
│   ├── catalog.yml                # Unity Catalog schemas + volumes
│   ├── apps/reiq_app.yml          # App resource definition
│   ├── pipelines/
│   │   └── bronze_ingestion.yml   # Single unified DLT pipeline (all 13 notebooks)
│   └── jobs/
│       ├── 00_data_generation.yml # Synthetic data generator job
│       ├── 01_pipeline_orchestration.yml
│       └── 02_demo_reset.yml      # Full reset: regen + pipeline full-refresh
│
├── src/
│   ├── data_generation/           # Synthetic data generators (demo only)
│   │   ├── main.py                # Entry point: --catalog --schema --reset
│   │   └── generators/            # agency, agent, property, listing, transaction, appraisal
│   └── pipelines/
│       ├── bronze/                # DLT: read from source Delta tables
│       ├── silver/                # DLT: cleanse + compute price_delta_pct
│       └── gold/                  # DLT: market aggregates, agent/agency benchmarks, etc.
│
└── notebooks/
    ├── 01_setup_lakebase.py       # Create Lakebase tables + seed demo users
    ├── 02_setup_catalog.py        # UC permissions + row-level security
    ├── 03_demo_reset.py           # Clear Lakebase state for demo
    └── 04_connect_reiq_data.py    # Guide for connecting real REIQ data
```

---

## Data Pipeline

Data flows through three layers in a single DLT pipeline.

### Bronze — Source

The bronze layer reads from Delta tables written by the data generation job (or real REIQ form data). Five tables:

| Table | What it contains |
|---|---|
| `bronze_listings` | One row per property listing. Has `list_price`, `list_date`, `property_type`, `suburb`, `lga`. |
| `bronze_transactions` | One row per completed sale/lease. Has `final_price`, `settlement_date`, `days_on_market`, `finance_flag`, `purchaser_state`. |
| `bronze_appraisals` | Appraisal request events with `appraisal_type`, `request_date`, `suburb`. |
| `bronze_agents` | Agent profiles with REIQ membership status. |
| `bronze_agencies` | Agency profiles with suburb, LGA, membership tier. |

### Silver — Enriched

| Table | What it adds |
|---|---|
| `silver_listing_transactions` | Joins listings + transactions. **Computes `price_delta_pct`** = `(final_price - list_price) / list_price × 100`. This is the hero metric. |
| `silver_agents` | Normalised email, validated `reiq_status` (active/lapsed/none). |
| `silver_properties` | Geocoded suburb coordinates and tier classification (inner Brisbane, Gold Coast, etc.). |

### Gold — Analytics

| Table | Grain | Used by |
|---|---|---|
| `gold_market_monthly` | suburb × property_type × year_month | Market Insights, Finance, Dashboard KPIs |
| `gold_agent_metrics` | agent_id × property_type × year_month | Agent Benchmark — includes peer percentile bands |
| `gold_agency_metrics` | agency_id × property_type × year_month | Agency Benchmark |
| `gold_buyer_origins` | purchaser_state × purchaser_postcode × suburb × year_month | Buyer Origins |
| `gold_appraisal_trends` | agency_id × suburb × appraisal_type × year_month | Appraisals |
| `gold_media_summary` | lga × property_type × settlement_quarter | Media Portal — no agent/agency IDs |

### How `price_delta_pct` is computed

```python
# silver/build_metrics.py
price_delta_pct = (final_price - list_price) / list_price * 100
```

A positive value means the property sold above its listing price. A negative value means it sold below. Only REIQ has both data points from the same form, making this metric exclusive.

---

## The Demo Persona System

The app uses a role selector dropdown rather than real SSO wiring, making it easy to demonstrate different views in a live session.

Three personas are pre-configured with real agent/agency UUIDs from the synthetic data:

| Persona | Who | What they see |
|---|---|---|
| **Agent View** | Melissa Ashley, Sandoval Real Estate | Personal performance vs anonymised peer benchmarks. Agent Benchmark and Agency Benchmark pages are unlocked. |
| **Agency View** | Sandoval Real Estate | Agency-level metrics, all agents in the agency, peer agency comparison. |
| **Media Portal** | Aggregated data only | Market Insights, Buyer Origins, Finance, Appraisals, and Media Portal with press-ready stats and CSV export. Agent/Agency Benchmark pages are locked. |

Switching persona is instant — it updates a Zustand store, writes to `sessionStorage` (so API headers are updated), and React Query invalidates all cached data.

---

## Pages

### Dashboard
Landing page with 4 KPI tiles (Median Price Delta, Days on Market, Finance Share, Total Transactions) pulled from the current period's gold tables. For the Agent persona, shows a personal performance panel with peer comparison. Includes the REIQ differentiator callout.

### Market Insights
The hero page. Shows:
- **Price Delta Chart**: Two bars (median list price vs median sale price) with a colour-coded line showing the delta % — green above list, red below. Callout: *"Only REIQ has both listing AND final sale data for Queensland."*
- **Delta Distribution Histogram**: Distribution of price delta % buckets (< -10% through > +10%).
- **Time on Market Chart**: Median days on market with IQR band and 12-month rolling average.
- **FilterBar**: Date range, property type (residential sale/PM/rural/commercial/lease/buyers agency), LGA.

### Agent Benchmark
Personal agent performance page (locked for Media persona):
- 4 KPI tiles: Avg Price Delta, Avg Days on Market, Total Transactions, Delta Ranking
- Percentile callout banners: "You are in the top X% of agents in [LGA] for price delta performance"
- **Performance Radar**: 5-axis radar comparing You vs Peer Median across Price Delta, TOM, Volume, Delta Rank, TOM Rank
- Price Delta Trend and Time on Market Trend line charts

### Agency Benchmark
Agency-level view (locked for Media persona):
- KPI tiles comparing agency vs peer agencies (anonymised)
- Performance Radar
- Monthly Price Delta bar chart
- Peer percentile stats panel

### Buyer Origins
Where buyers are coming from:
- 5 KPI tiles: QLD (70%), NSW (11.1%), VIC (7.7%), Other States (5.8%), Overseas (5.5%)
- Horizontal bar chart by state
- Pie chart of origin share
- Detail table: state, postcode, buyer count, median price, finance %

### Finance Analytics
Finance vs cash purchase trends:
- 3 KPI tiles: Financed %, Cash %, Avg Finance Share
- Donut chart with centre label
- 12-month line chart of finance share over time

### Rental Appraisals
Appraisal volume trends:
- 4 KPI tiles: Total, Monthly Average, Latest Month (with MoM badge), Peak Month
- Area chart with gradient fill (REIQ red)
- Monthly detail table with MoM change badges

### Media Portal
PII-free aggregated stats (locked for Agent/Agency personas):
- Quarter, LGA, and property type filters
- 4 KPI tiles: Median Price Delta (+2.08%), Median Days on Market, Finance Share, Total Transactions
- **Press-Ready Summary**: Auto-generated paragraph formatted for press release use
- **Export CSV** button (top right) — downloads `gold_media_summary` rows for the selected filters

### Settings
- Persona switcher with radio cards (Agent/Agency/Media)
- Current session info panel showing agent name, agency, and UUIDs
- About section with REIQ branding

---

## Deployment Guide

### Prerequisites

1. A Databricks workspace (FEVM or customer workspace) with:
   - Serverless compute enabled
   - Unity Catalog enabled
   - Databricks Apps enabled
2. Databricks CLI v1.2.1+ (`brew install databricks/tap/databricks`)
3. Node.js 18+ and npm

### Step 1 — Authenticate

```bash
databricks auth login --host https://YOUR-WORKSPACE.cloud.databricks.com --profile YOUR-PROFILE
```

### Step 2 — Configure `databricks.yml`

Update the `dev` target variables:

```yaml
targets:
  dev:
    workspace:
      host: https://YOUR-WORKSPACE.cloud.databricks.com
    variables:
      catalog: YOUR_CATALOG_NAME          # e.g. dc_demo_workspace_01_catalog
      deployed_schema: YOUR_SCHEMA_PREFIX # e.g. dev_yourname_reiq_property_insights
      warehouse_id: YOUR_WAREHOUSE_ID     # find in SQL Warehouses UI
```

> **Note on schema naming**: DABs dev mode auto-prefixes schema resource names with `dev_[username]_`. The `schema` variable controls DLT pipeline targets (DABs manages this). The `deployed_schema` variable is what the data generation job and app use to find the tables at runtime — set it to match the actual deployed schema name.

### Step 3 — Create a Lakebase instance

In your workspace: **Compute → Lakebase → Create instance**. Note the PostgreSQL host endpoint.

### Step 4 — Configure `app/app.yaml`

Copy `app/app.yaml.example` to `app/app.yaml` and fill in:

```yaml
command: ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
env:
  - name: CATALOG
    value: "YOUR_CATALOG_NAME"
  - name: SCHEMA
    value: "YOUR_DEPLOYED_SCHEMA_PREFIX"      # matches deployed_schema in databricks.yml
  - name: LAKEBASE_HOST
    value: "YOUR-LAKEBASE-HOST.database.cloud.databricks.com"
  - name: LAKEBASE_DATABASE
    value: "reiq_app"
  - name: WAREHOUSE_ID
    value: "YOUR_WAREHOUSE_ID"
```

### Step 5 — Build the frontend

```bash
cd app/frontend
npm install
npm run build
```

### Step 6 — Deploy the bundle

```bash
# Set env vars to bypass Terraform token refresh issue on CLI v1.2+
TOKEN=$(databricks auth token --profile YOUR-PROFILE | python3 -c "import json,sys; print(json.load(sys.stdin)['access_token'])")
env -i HOME=$HOME PATH=$PATH \
  DATABRICKS_TOKEN=$TOKEN \
  DATABRICKS_HOST=https://YOUR-WORKSPACE.cloud.databricks.com \
  databricks bundle deploy --auto-approve
```

This creates:
- UC schemas (`bronze`, `silver`, `gold`)
- The unified DLT pipeline
- 3 Databricks Jobs
- The App resource

### Step 7 — Set up Lakebase

Run `notebooks/01_setup_lakebase.py` in your workspace (set the `lakebase_host` widget).

This creates the 5 Lakebase tables and seeds 3 demo user profiles.

### Step 8 — Grant UC permissions

Run `notebooks/02_setup_catalog.py` in your workspace. This grants `USE SCHEMA` and `SELECT` on the gold schema to `account users`.

> Without this step, the app's SQL queries will return `INSUFFICIENT_PERMISSIONS` errors.

### Step 9 — Generate synthetic data (demo)

Trigger the data generation job from the Databricks Jobs UI:
`reiq-00-data-generation-dev` → Run now

This writes ~30,000 rows across the bronze Delta tables.

### Step 10 — Run the pipeline

Trigger the orchestration job:
`reiq-01-pipeline-orchestration-dev` → Run now

This runs the unified DLT pipeline (Bronze → Silver → Gold) and takes ~3–5 minutes.

### Step 11 — Deploy and start the app

```bash
databricks --profile=YOUR-PROFILE apps deploy reiq-property-insights \
  --source-code-path "/Workspace/Users/YOUR-EMAIL/.bundle/reiq-property-insights/dev/files/app"

databricks --profile=YOUR-PROFILE apps start reiq-property-insights
```

The app will be live at your workspace's app URL.

### Step 12 — Update demo persona IDs

After generating data, find real agent IDs for the demo:

```sql
SELECT agent_id, agency_id, lga, SUM(transaction_count) as total
FROM `CATALOG`.`SCHEMA_gold`.`gold_agent_metrics`
GROUP BY agent_id, agency_id, lga
ORDER BY total DESC
LIMIT 5
```

Update `app/frontend/src/store/persona.ts` with a real `agentId` and `agencyId`, rebuild, and redeploy.

---

## Full Demo Reset

Run `reiq-02-demo-reset-dev` from the Jobs UI. This:
1. Re-runs data generation with `--reset` flag
2. Full-refreshes the DLT pipeline (clears all Gold tables and rebuilds)

---

## Connecting Real REIQ Data

See `notebooks/04_connect_reiq_data.py` for the complete guide. The short version:

### Form type → Bronze table mapping

| REIQ form type | Target `property_type` value | `transaction_type` |
|---|---|---|
| Residential Sales | `residential_sale` | `sale` |
| Residential Property Management | `residential_pm` | `rental` |
| Rural Sales | `rural_sale` | `sale` |
| Commercial/Business Sales | `commercial_sale` | `sale` |
| Commercial/Business Leasing | `commercial_lease` | `lease` |
| Buyers Agency | `buyers_agency` | `sale` |

### Critical field mapping

| Bronze column | REIQ form field |
|---|---|
| `list_price` | "Listed price" / "Asking price" / "Weekly rent (listed)" |
| `final_price` | "Contract price" / "Sale price" / "Agreed rent" |
| `list_date` | "Date listed" |
| `settlement_date` | "Settlement date" / "Lease commencement date" |
| `days_on_market` | Compute as: `settlement_date - list_date` |
| `finance_flag` | "Subject to finance" checkbox (Boolean) |
| `purchaser_state` | Buyer's state of residence |
| `lga` | Local Government Area — use standard QLD LGA names (see below) |

### LGA name standardisation

The app filters by LGA name. Use these exact values:

```
Brisbane City, Gold Coast City, Sunshine Coast, Noosa,
Cairns, Townsville City, Toowoomba, Ipswich City
```

If your source data uses abbreviated names (e.g. "BCC", "GCC"), normalise them in the Silver pipeline or when loading bronze.

### Loading options

**Option A — JDBC from REIQ's forms database**
```python
raw_data = spark.read.jdbc(url=jdbc_url, table="dbo.CompletedForms", properties=connection_props)
```

**Option B — CSV/Parquet via Auto Loader**
```python
# Drop CSV exports into a UC Volume; Auto Loader picks them up automatically
spark.readStream.format("cloudFiles").option("cloudFiles.format", "csv").load(volume_path)
```

**Option C — Direct Delta table reference**
```python
bronze_listings = spark.table("existing_catalog.raw_schema.listing_forms")
```

After loading, trigger `reiq-01-pipeline-orchestration` and the Gold tables regenerate automatically.

### Data refresh schedule

| Frequency | Approach |
|---|---|
| Daily | Append new form submissions to bronze tables, trigger pipeline |
| Weekly | Run `reiq-02-demo-reset` job for a clean full rebuild |

Set up via **Workflows → Jobs → Edit → Schedule**.

---

## Key Design Decisions

**Single DLT pipeline for all layers**
Bronze, Silver, and Gold notebooks all run in the same DLT pipeline. This allows `dlt.read("bronze_listings")` in the silver notebooks to resolve correctly — cross-pipeline `dlt.read()` references don't work in Databricks DLT.

**`deployed_schema` vs `schema` variables**
DABs dev mode adds a `dev_[username]_` prefix to all DLT pipeline targets and UC schema names. The `schema` variable controls what DABs registers (and gets prefixed automatically). The `deployed_schema` variable is the *actual* name used at runtime by the data generation job and the app. For prod, these are identical; in dev they diverge.

**Lakebase for profile/alerts only**
Unity Catalog Delta tables handle all analytics queries. Lakebase handles only fast transactional app state (saved views, alert subscriptions, export audit log). This keeps warehouse query latency acceptable for the interactive analytics path while giving sub-millisecond reads for profile operations.

**Row-level security via peer anonymisation**
Agent benchmark data is never served as raw rows per peer — only as aggregated percentile bands (`PERCENTILE_CONT` over a window partitioned by LGA and property type). This ensures agents can see how they rank without exposing individual peer data.

**Token auth bypass for `bundle deploy`**
CLI v1.2+ changed OAuth credential storage to the macOS keychain. The Terraform provider inside `bundle deploy` can't refresh the token correctly in some environments. The workaround is to extract a fresh token and pass it as `DATABRICKS_TOKEN` env var with `env -i` to clear the profile config:

```bash
TOKEN=$(databricks auth token --profile PROFILE | python3 -c "import json,sys; print(json.load(sys.stdin)['access_token'])")
env -i HOME=$HOME PATH=$PATH DATABRICKS_TOKEN=$TOKEN DATABRICKS_HOST=https://WORKSPACE.cloud.databricks.com \
  databricks bundle deploy --auto-approve
```

---

## API Reference

All endpoints are prefixed `/api/`. The backend serves the React SPA for all non-API routes.

| Method | Path | Description |
|---|---|---|
| GET | `/api/market/price-delta` | Monthly price delta with P25/P75 bands. Query params: `date_from`, `date_to`, `property_type`, `lga`, `suburb` |
| GET | `/api/market/time-on-market` | Monthly median TOM with IQR. Same query params. |
| GET | `/api/market/summary` | Current and prior period headline KPIs for Dashboard tiles |
| GET | `/api/agent/me/metrics` | Agent's own monthly metrics. Reads `X-Demo-Agent-Id` header. |
| GET | `/api/agent/me/benchmark` | Agent vs anonymised peer percentile bands |
| GET | `/api/agency/{id}/metrics` | Agency monthly metrics |
| GET | `/api/agency/{id}/benchmark` | Agency vs peer agencies |
| GET | `/api/purchaser/origins` | Buyer origin counts by state/postcode |
| GET | `/api/purchaser/summary` | QLD/NSW/VIC/Other/Overseas % split |
| GET | `/api/finance/share` | Finance share %, overall and monthly trend |
| GET | `/api/appraisals/trends` | Monthly appraisal volumes with MoM change |
| GET | `/api/media/summary` | PII-free aggregated market stats by quarter/LGA |
| GET | `/api/media/export.csv` | Streams `gold_media_summary` as CSV download |
| GET | `/api/profile/me` | Upsert + return user profile from Lakebase |
| GET/POST/DELETE | `/api/profile/views` | Saved dashboard view CRUD |

### Demo persona headers

The frontend injects these headers on every API request, set from the active persona in `sessionStorage`:

```
X-Demo-Persona: agent | agency | media
X-Demo-Agent-Id: <agent_uuid>
X-Demo-Agency-Id: <agency_uuid>
```

The backend reads these to scope queries to the active persona's data.

---

## Live URL

```
https://reiq-property-insights-7474658792558172.aws.databricksapps.com
```

Requires Databricks SSO (Okta) — any user in the FEVM account can access it.
