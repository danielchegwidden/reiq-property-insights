# Databricks notebook source
import dlt
from pyspark.sql import functions as F

catalog = spark.conf.get("catalog")
schema = spark.conf.get("schema")


@dlt.table(
    name="bronze_listings",
    comment="Raw REIQ listing form data",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect("valid_listing_id", "listing_id IS NOT NULL")
@dlt.expect("valid_list_price", "list_price > 0")
def bronze_listings():
    return spark.table(f"`{catalog}`.`{schema}_bronze`.`bronze_listings`")
