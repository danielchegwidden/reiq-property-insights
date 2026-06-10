# Databricks notebook source
import dlt
from pyspark.sql import functions as F

catalog = spark.conf.get("catalog")
schema = spark.conf.get("schema")


@dlt.table(
    name="bronze_agents",
    comment="Raw REIQ agent registration and membership data",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect("valid_agent_id", "agent_id IS NOT NULL")
def bronze_agents():
    return spark.table(f"`{catalog}`.`{schema}_bronze`.`bronze_agents`")
