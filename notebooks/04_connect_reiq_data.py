# Databricks notebook source
# MAGIC %md
# MAGIC # Connecting Real REIQ Data
# MAGIC
# MAGIC This notebook replaces the synthetic demo data with real REIQ form data.
# MAGIC The pipeline architecture stays identical — only the data loading step changes.
# MAGIC
# MAGIC ## Overview
# MAGIC
# MAGIC The app reads from 6 bronze tables in Unity Catalog:
# MAGIC
# MAGIC | Table | Source form data | Key fields |
# MAGIC |---|---|---|
# MAGIC | `bronze_listings` | Listing forms (residential, rural, commercial, buyers agency) | list_price, list_date, property_type, suburb, postcode, lga |
# MAGIC | `bronze_transactions` | Completed sale/lease forms | final_price, settlement_date, days_on_market, finance_flag, purchaser_postcode, purchaser_state |
# MAGIC | `bronze_appraisals` | Appraisal request forms | appraisal_type, request_date, suburb, lga |
# MAGIC | `bronze_agents` | Agent profiles + REIQ membership | agent_name, membership_status, license_number, email |
# MAGIC | `bronze_agencies` | Agency profiles | agency_name, suburb, lga, membership_tier |
# MAGIC | `bronze_properties` | Property records (optional — can derive from listings) | suburb, postcode, lga, property_type |
# MAGIC
# MAGIC ## Step 1 — Identify your REIQ data source
# MAGIC
# MAGIC REIQ's ~320 form types need to be mapped to the 6 bronze tables above.
# MAGIC The mapping is straightforward:
# MAGIC
# MAGIC **Residential Sales forms** → `bronze_listings` + `bronze_transactions`
# MAGIC - `list_price` = Form field: "Listed price" or "Asking price"
# MAGIC - `final_price` = Form field: "Contract price" or "Sale price"
# MAGIC - `list_date` = Form field: "Date listed"
# MAGIC - `settlement_date` = Form field: "Settlement date"
# MAGIC - `days_on_market` = settlement_date - list_date (compute if not stored)
# MAGIC - `finance_flag` = Form field: "Subject to finance" (Yes/No)
# MAGIC - `property_type` = "residential_sale"
# MAGIC
# MAGIC **Residential Property Management forms** → `bronze_listings` + `bronze_transactions`
# MAGIC - `list_price` = "Weekly rent (listed)"
# MAGIC - `final_price` = "Weekly rent (agreed)"
# MAGIC - `property_type` = "residential_pm"
# MAGIC - `transaction_type` = "rental"
# MAGIC
# MAGIC **Rural Sales** → same pattern as residential, `property_type` = "rural_sale"
# MAGIC **Commercial/Business Sales** → `property_type` = "commercial_sale"
# MAGIC **Commercial/Business Leasing** → `property_type` = "commercial_lease", `transaction_type` = "lease"
# MAGIC **Buyers Agency** → `property_type` = "buyers_agency"
# MAGIC
# MAGIC **Appraisal Request forms** → `bronze_appraisals`
# MAGIC - `appraisal_type` = "rental" or "sale"
# MAGIC - `request_date` = Date the appraisal was requested

# COMMAND ----------
# MAGIC %md
# MAGIC ## Step 2 — Load REIQ data into the bronze tables
# MAGIC
# MAGIC **Option A: Load from existing database/API (recommended)**
# MAGIC
# MAGIC If REIQ's form data is in a database or API, write a notebook that:
# MAGIC 1. Connects to the source (JDBC, REST API, files)
# MAGIC 2. Transforms to match the bronze schema below
# MAGIC 3. Writes to the bronze Delta tables

# COMMAND ----------

# Configuration — update these for your environment
CATALOG = spark.conf.get("catalog", "reiq_catalog")
SCHEMA = spark.conf.get("schema", "reiq_property_insights")
BRONZE_SCHEMA = f"{SCHEMA}_bronze"

print(f"Target: {CATALOG}.{BRONZE_SCHEMA}")

# COMMAND ----------
# MAGIC %md
# MAGIC ### Bronze table schemas
# MAGIC
# MAGIC Copy these exact column names and types when loading real data.

# COMMAND ----------

# bronze_listings schema
LISTINGS_SCHEMA = """
  listing_id        STRING NOT NULL,   -- Unique ID per listing (e.g. form submission ID)
  agent_id          STRING NOT NULL,   -- Links to bronze_agents.agent_id
  agency_id         STRING NOT NULL,   -- Links to bronze_agencies.agency_id
  property_id       STRING,            -- Optional property identifier
  list_price        DOUBLE NOT NULL,   -- Listed price (AUD). For rentals: weekly rent
  list_date         DATE NOT NULL,     -- Date property listed
  property_type     STRING NOT NULL,   -- One of: residential_sale | residential_pm |
                                       --         rural_sale | commercial_sale |
                                       --         commercial_lease | buyers_agency
  suburb            STRING NOT NULL,
  postcode          STRING NOT NULL,
  lga               STRING NOT NULL,   -- Local Government Area (e.g. "Brisbane City")
  status            STRING NOT NULL,   -- "active" | "settled"
  _ingested_at      TIMESTAMP
"""

# bronze_transactions schema
TRANSACTIONS_SCHEMA = """
  transaction_id      STRING NOT NULL,  -- Unique ID per completed transaction
  listing_id          STRING NOT NULL,  -- Links to bronze_listings.listing_id
  agent_id            STRING NOT NULL,
  agency_id           STRING NOT NULL,
  final_price         DOUBLE NOT NULL,  -- Final agreed price (AUD)
  settlement_date     DATE NOT NULL,    -- Settlement date
  days_on_market      INT NOT NULL,     -- Days between list_date and settlement_date
  finance_flag        BOOLEAN NOT NULL, -- True if purchased with finance
  finance_amount      DOUBLE,           -- Loan amount (optional)
  purchaser_postcode  STRING,           -- Buyer's home postcode
  purchaser_state     STRING,           -- Buyer's state: QLD | NSW | VIC | SA | WA | TAS | NT | ACT | OVERSEAS
  transaction_type    STRING NOT NULL,  -- "sale" | "lease" | "rental"
  _ingested_at        TIMESTAMP
"""

print("Schemas defined. See above for column requirements.")

# COMMAND ----------
# MAGIC %md
# MAGIC ### Option A: Load from REIQ forms database via JDBC

# COMMAND ----------

# EXAMPLE — adapt connection details for REIQ's actual database
# Uncomment and fill in real credentials

# jdbc_url = "jdbc:sqlserver://reiq-forms-db.database.windows.net:1433;database=FormsDB"
# connection_properties = {
#     "user": dbutils.secrets.get("reiq", "db_user"),
#     "password": dbutils.secrets.get("reiq", "db_password"),
#     "driver": "com.microsoft.sqlserver.jdbc.SQLServerDriver"
# }

# # Load residential sales
# raw_res_sales = spark.read.jdbc(
#     url=jdbc_url,
#     table="(SELECT * FROM dbo.ResidentialSalesForms WHERE form_status = 'SETTLED') t",
#     properties=connection_properties
# )

# COMMAND ----------
# MAGIC %md
# MAGIC ### Option B: Load from CSV/Parquet files in a UC Volume

# COMMAND ----------

# EXAMPLE — if REIQ exports form data as CSV files
# Place files in the UC Volume and run Auto Loader

# from pyspark.sql import functions as F

# raw_listings = (
#     spark.readStream
#     .format("cloudFiles")
#     .option("cloudFiles.format", "csv")
#     .option("cloudFiles.schemaLocation", f"/Volumes/{CATALOG}/{BRONZE_SCHEMA}/raw/_schema/listings")
#     .load(f"/Volumes/{CATALOG}/{BRONZE_SCHEMA}/raw/listings/")
# )

# COMMAND ----------
# MAGIC %md
# MAGIC ### Option C: Manual one-off load from a DataFrame (for testing)
# MAGIC
# MAGIC Use this to load a sample of real data to validate the pipeline before full integration.

# COMMAND ----------

# EXAMPLE — load from an existing Databricks table or Delta path
# If REIQ already has data in Databricks, point directly to it:

# real_listings = spark.table("reiq_source_catalog.raw_schema.form_listings")
#
# Transform to bronze schema:
# bronze_listings = real_listings.select(
#     F.col("form_id").alias("listing_id"),
#     F.col("agent_license_no").alias("agent_id"),
#     F.col("office_id").alias("agency_id"),
#     F.col("asking_price").alias("list_price"),
#     F.col("date_listed").cast("date").alias("list_date"),
#     F.lit("residential_sale").alias("property_type"),
#     F.col("property_suburb").alias("suburb"),
#     F.col("property_postcode").alias("postcode"),
#     F.col("lga"),
#     F.when(F.col("settlement_date").isNotNull(), F.lit("settled")).otherwise(F.lit("active")).alias("status"),
#     F.current_timestamp().alias("_ingested_at"),
# )
#
# Write to bronze:
# bronze_listings.write.format("delta").mode("overwrite").option("overwriteSchema","true") \
#     .saveAsTable(f"`{CATALOG}`.`{BRONZE_SCHEMA}`.`bronze_listings`")

# COMMAND ----------
# MAGIC %md
# MAGIC ## Step 3 — Validate the data

# COMMAND ----------

# After loading, run these validation queries
for table in ["bronze_listings", "bronze_transactions", "bronze_appraisals", "bronze_agents", "bronze_agencies"]:
    try:
        count = spark.sql(f"SELECT COUNT(*) as n FROM `{CATALOG}`.`{BRONZE_SCHEMA}`.`{table}`").collect()[0]["n"]
        print(f"  ✓ {table}: {count:,} rows")
    except Exception as e:
        print(f"  ✗ {table}: {e}")

# COMMAND ----------
# MAGIC %md
# MAGIC ## Step 4 — Run the pipeline to generate Gold analytics tables

# COMMAND ----------

# After loading real data, trigger the pipeline orchestration job:
#   Workflows → Jobs → "reiq-01-pipeline-orchestration-dev" → Run now
#
# Or from CLI:
#   databricks jobs run-now <pipeline_orchestration_job_id>
#
# The pipeline will:
#   1. Validate bronze data quality
#   2. Build silver_listing_transactions with price_delta_pct computed
#   3. Generate all gold aggregation tables
#
# Total pipeline time: ~5-10 minutes for up to 5 years of data

# COMMAND ----------
# MAGIC %md
# MAGIC ## Step 5 — Update demo persona IDs
# MAGIC
# MAGIC After loading real data, update the app's demo persona store with real agent/agency IDs.
# MAGIC Query the gold_agent_metrics table to find agents with meaningful data:

# COMMAND ----------

top_agents = spark.sql(f"""
    SELECT agent_id, agency_id, lga, SUM(transaction_count) as total
    FROM `{CATALOG}`.`{SCHEMA}_gold`.`gold_agent_metrics`
    GROUP BY agent_id, agency_id, lga
    ORDER BY total DESC
    LIMIT 5
""")
display(top_agents)

# Update app/frontend/src/store/persona.ts with real agent_id and agency_id values

# COMMAND ----------
# MAGIC %md
# MAGIC ## Step 6 — LGA name consistency
# MAGIC
# MAGIC The app filters by LGA names. Ensure your data uses the standard QLD LGA names:
# MAGIC - Brisbane City (not "BCC" or "Brisbane")
# MAGIC - Gold Coast City (not "Gold Coast")
# MAGIC - Sunshine Coast (not "Sunshine Coast Regional Council")
# MAGIC - Noosa, Cairns, Townsville City, Toowoomba, Ipswich City
# MAGIC
# MAGIC Run this to check what LGAs are in your data:

# COMMAND ----------

lgas = spark.sql(f"""
    SELECT lga, COUNT(*) as listing_count
    FROM `{CATALOG}`.`{BRONZE_SCHEMA}`.`bronze_listings`
    GROUP BY lga ORDER BY listing_count DESC LIMIT 20
""")
display(lgas)

# If LGA names don't match the app's filter list, update QLD_LGAS in:
#   app/frontend/src/types/index.ts

# COMMAND ----------
# MAGIC %md
# MAGIC ## Data Refresh Schedule
# MAGIC
# MAGIC For ongoing updates, set up the `reiq-01-pipeline-orchestration` job on a schedule:
# MAGIC - **Daily**: Append new form submissions to bronze tables, run pipeline
# MAGIC - **Weekly full refresh**: Run `reiq-02-demo-reset` for a clean rebuild
# MAGIC
# MAGIC Set up via Workflows → Jobs → Edit → Schedule → choose Cron or daily trigger.
