# Databricks notebook source
import dlt
from pyspark.sql import functions as F

catalog = spark.conf.get("catalog")
schema = spark.conf.get("schema")


@dlt.table(
    name="bronze_appraisals",
    comment="Raw REIQ appraisal request data",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect("valid_appraisal_id", "appraisal_id IS NOT NULL")
@dlt.expect("valid_request_date", "request_date IS NOT NULL")
def bronze_appraisals():
    return spark.table(f"`{catalog}`.`{schema}_bronze`.`bronze_appraisals`")
