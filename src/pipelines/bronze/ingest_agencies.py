# Databricks notebook source
import dlt
from pyspark.sql import functions as F

catalog = spark.conf.get("catalog")
schema = spark.conf.get("schema")


@dlt.table(
    name="bronze_agencies",
    comment="Raw REIQ agency registration and profile data",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect("valid_agency_id", "agency_id IS NOT NULL")
def bronze_agencies():
    return spark.table(f"`{catalog}`.`{schema}_bronze`.`bronze_agencies`")
