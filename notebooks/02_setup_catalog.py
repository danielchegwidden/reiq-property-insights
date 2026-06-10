# Databricks notebook source
# MAGIC %md ## REIQ Unity Catalog Setup — Row-Level Security and Grants

# COMMAND ----------
# Get config from job params or defaults

catalog = dbutils.widgets.get("catalog") if dbutils.widgets.getAll().get("catalog") else spark.conf.get("catalog", "reiq_demo_catalog")
schema = dbutils.widgets.get("schema") if dbutils.widgets.getAll().get("schema") else spark.conf.get("schema", "reiq_property_insights")
gold_schema = f"{schema}_gold"
silver_schema = f"{schema}_silver"

print(f"Catalog: {catalog}")
print(f"Gold schema: {gold_schema}")

# COMMAND ----------
# MAGIC %md ## Apply Column Tags (PII)

spark.sql(f"""
    ALTER TABLE `{catalog}`.`{silver_schema}`.`silver_agents`
    ALTER COLUMN email SET TAGS ('pii' = 'true', 'sensitivity' = 'medium')
""")

print("Column tags applied")

# COMMAND ----------
# MAGIC %md ## Grant SELECT to users on Gold Tables

for table in ["gold_market_monthly", "gold_media_summary", "gold_buyer_origins", "gold_appraisal_trends"]:
    spark.sql(f"GRANT SELECT ON TABLE `{catalog}`.`{gold_schema}`.`{table}` TO `account users`")

print("Grants applied to public gold tables")

# COMMAND ----------
# MAGIC %md ## Verify Tables Exist

for schema_name, tables in [
    (f"{schema}_bronze", ["bronze_listings", "bronze_transactions", "bronze_appraisals", "bronze_agents", "bronze_agencies"]),
    (f"{schema}_silver", ["silver_listing_transactions", "silver_agents", "silver_agencies"]),
    (f"{schema}_gold", ["gold_market_monthly", "gold_agent_metrics", "gold_agency_metrics", "gold_media_summary"]),
]:
    for table in tables:
        count = spark.sql(f"SELECT COUNT(*) as n FROM `{catalog}`.`{schema_name}`.`{table}`").collect()[0]["n"]
        print(f"  ✓ {schema_name}.{table}: {count:,} rows")
