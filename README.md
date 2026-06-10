# REIQ Property Insights

A Databricks App demo for the Real Estate Institute of Queensland (REIQ) that delivers role-based property market analytics to agents, agency principals, and media users. The app surfaces live data from a Delta Lake medallion architecture and uses Lakebase (PostgreSQL) for user profiles, saved views, and alert subscriptions.

## Key Features

- **Role-based dashboards** — agents see their own listings and performance; agency principals see agency-wide metrics; media users see public market summaries
- **Market analytics** — monthly median prices, days on market, clearance rates, and buyer origin heatmaps
- **Agent and agency performance** — listing volume, conversion rates, and appraisal-to-listing funnels
- **Finance and purchaser insights** — buyer demographics, loan type distributions, and deposit analysis
- **Appraisals tracking** — pipeline views and trend analysis by suburb
- **Saved views** — users can bookmark filter combinations and set a default view per page
- **In-app alerts** — subscribe to price movement or volume thresholds; notifications stored in Lakebase
- **CSV export** — every data table supports one-click export with an audit trail in Lakebase

## Architecture

| Layer | Technology |
|---|---|
| Data storage | Unity Catalog (Delta Lake) — bronze / silver / gold medallion |
| Streaming ingest | Databricks Lakeflow (DLT pipelines) |
| Batch orchestration | Databricks Workflows |
| User state | Lakebase (managed PostgreSQL) |
| Backend API | FastAPI + Databricks SQL Connector + psycopg |
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| Hosting | Databricks Apps |
| IaC | Databricks Asset Bundles (DAB) |

Queries against the gold-layer Delta tables go through a SQL Warehouse via the Databricks SQL Connector. User profile, saved view, and alert data is stored in and read from Lakebase using psycopg over SSL.

## Prerequisites

- Databricks workspace with Unity Catalog enabled
- Databricks CLI v0.220+ installed and authenticated (`databricks auth login`)
- A SQL Warehouse (serverless recommended)
- A Lakebase instance with a database named `reiq_app`
- Node.js 20+ and npm (for building the frontend locally)
- Python 3.11+ (for local backend development)

## Deployment Steps

1. **Clone the repo and install the CLI**
   ```bash
   git clone <repo-url> && cd reiq-property-insights
   databricks auth login --host <your-workspace-url>
   ```

2. **Set bundle variables**
   Edit `databricks.yml` or pass overrides at deploy time. At minimum you need `warehouse_id` and `lakebase_host`:
   ```bash
   databricks bundle deploy \
     --var warehouse_id=<your-warehouse-id> \
     --var lakebase_host=<your-lakebase-host>
   ```

3. **Generate synthetic data**
   Run the data generation job from the Databricks UI or CLI:
   ```bash
   databricks bundle run 00_data_generation
   ```

4. **Run the bronze ingestion pipeline**
   ```bash
   databricks bundle run bronze_ingestion
   ```

5. **Run the silver and gold pipelines**
   ```bash
   databricks bundle run silver_transform
   databricks bundle run gold_analytics
   ```

6. **Set up Lakebase schema and seed demo users**
   Open `notebooks/01_setup_lakebase.py` in your workspace and run it, or trigger it from the orchestration job:
   ```bash
   databricks bundle run 01_pipeline_orchestration
   ```

7. **Apply Unity Catalog grants**
   Run `notebooks/02_setup_catalog.py` to apply column PII tags and grant SELECT on gold tables to `account users`.

8. **Build the frontend and deploy the app**
   ```bash
   cd app/frontend && npm install && npm run build && cd ../..
   cp app/app.yaml.example app/app.yaml
   # Fill in LAKEBASE_HOST and WAREHOUSE_ID in app/app.yaml
   databricks bundle deploy && databricks apps deploy reiq-property-insights
   ```

## Local Development

### Backend

```bash
cd app
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Set environment variables
export CATALOG=reiq_demo_catalog
export SCHEMA=reiq_property_insights
export LAKEBASE_HOST=<your-lakebase-host>
export LAKEBASE_DATABASE=reiq_app
export WAREHOUSE_ID=<your-warehouse-id>

uvicorn backend.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`.

### Frontend

```bash
cd app/frontend
npm install
npm run dev   # starts Vite dev server on http://localhost:5173
```

The Vite config proxies `/api/*` requests to the local backend on port 8000.

### Building for production

```bash
cd app/frontend && npm run build
# Output lands in app/frontend/dist — FastAPI serves it as static files
```

## Project Structure

```
reiq-property-insights/
├── databricks.yml              # Asset Bundle config (targets: dev, prod)
├── resources/
│   ├── catalog.yml             # Unity Catalog resource definitions
│   ├── jobs/                   # Workflow job definitions
│   │   ├── 00_data_generation.yml
│   │   ├── 01_pipeline_orchestration.yml
│   │   └── 02_demo_reset.yml
│   ├── pipelines/              # DLT pipeline definitions
│   │   ├── bronze_ingestion.yml
│   │   ├── silver_transform.yml
│   │   └── gold_analytics.yml
│   └── apps/                   # Databricks App resource definition
├── src/
│   ├── common/                 # Shared catalog helpers
│   ├── data_generation/        # Synthetic data scripts
│   └── pipelines/
│       ├── bronze/             # DLT bronze ingestion notebooks
│       ├── silver/             # DLT silver transform notebooks
│       └── gold/               # DLT gold analytics notebooks
├── notebooks/
│   ├── 01_setup_lakebase.py    # Create Lakebase schema and seed demo users
│   ├── 02_setup_catalog.py     # Apply UC grants and PII tags
│   └── 03_demo_reset.py        # Reset Lakebase state for a clean demo
└── app/
    ├── app.yaml.example        # Template — copy to app.yaml and fill in values
    ├── requirements.txt
    ├── backend/
    │   ├── main.py             # FastAPI entrypoint
    │   ├── config.py           # Environment config
    │   ├── db.py               # Lakebase and SQL Warehouse connections
    │   ├── sql_service.py      # Query execution helpers
    │   └── routers/            # One router per dashboard section
    └── frontend/
        ├── src/                # React + TypeScript source
        └── dist/               # Built output (git-ignored)
```

## Demo Reset

To clear user-generated state (saved views, alerts, export logs) and return to a clean demo state:

1. Run `notebooks/03_demo_reset.py` in the workspace, or trigger the `02_demo_reset` job:
   ```bash
   databricks bundle run 02_demo_reset
   ```

2. To also regenerate the underlying synthetic property data, run the data generation job afterwards:
   ```bash
   databricks bundle run 00_data_generation
   ```

Demo user credentials for the hosted app:

| Role | Email |
|---|---|
| Agent | demo-agent@reiq-demo.com |
| Agency Principal | demo-agency@reiq-demo.com |
| Media | demo-media@reiq-demo.com |
