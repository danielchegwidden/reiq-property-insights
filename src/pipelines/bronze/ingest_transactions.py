# Databricks notebook source
import dlt
from pyspark.sql import functions as F

catalog = spark.conf.get("catalog")
schema = spark.conf.get("schema")


@dlt.table(
    name="bronze_transactions",
    comment="Raw REIQ transaction / settlement data",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect("valid_transaction_id", "transaction_id IS NOT NULL")
@dlt.expect("valid_final_price", "final_price > 0")
@dlt.expect("valid_days_on_market", "days_on_market >= 0")
def bronze_transactions():
    return spark.table(f"`{catalog}`.`{schema}_bronze`.`bronze_transactions`")
