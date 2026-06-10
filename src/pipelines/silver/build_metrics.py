# Databricks notebook source
import dlt
from pyspark.sql import functions as F


@dlt.table(
    name="silver_listing_transactions",
    comment=(
        "Joined listing-transaction records with price delta metrics, "
        "agent and agency context, and temporal dimensions"
    ),
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect_or_drop("valid_listing_id", "listing_id IS NOT NULL")
@dlt.expect_or_drop("valid_transaction_id", "transaction_id IS NOT NULL")
@dlt.expect_or_drop("positive_final_price", "final_price > 0")
@dlt.expect_or_drop("positive_list_price", "list_price > 0")
def silver_listing_transactions():
    listings = dlt.read("bronze_listings")
    transactions = dlt.read("bronze_transactions")
    agents = dlt.read("bronze_agents")
    agencies = dlt.read("bronze_agencies")

    # Prefix ambiguous columns before joining
    listings_prefixed = listings.select(
        F.col("listing_id"),
        F.col("agent_id").alias("listing_agent_id"),
        F.col("agency_id").alias("listing_agency_id"),
        F.col("property_type"),
        F.col("suburb").alias("listing_suburb"),
        F.col("postcode").alias("listing_postcode"),
        F.col("list_price"),
        F.col("list_date"),
    )

    transactions_prefixed = transactions.select(
        F.col("transaction_id"),
        F.col("listing_id").alias("txn_listing_id"),
        F.col("agent_id"),
        F.col("agency_id"),
        F.col("final_price"),
        F.col("settlement_date"),
        F.col("days_on_market"),
        F.col("finance_flag"),
        F.col("transaction_type"),
        F.col("purchaser_state"),
        F.col("purchaser_postcode"),
    )

    # Join listings to transactions
    joined = transactions_prefixed.join(
        listings_prefixed,
        transactions_prefixed["txn_listing_id"] == listings_prefixed["listing_id"],
        how="inner",
    ).drop("txn_listing_id")

    # Resolve agent_id / agency_id: prefer transaction-level, fall back to listing
    joined = (
        joined
        .withColumn(
            "agent_id",
            F.coalesce(F.col("agent_id"), F.col("listing_agent_id")),
        )
        .withColumn(
            "agency_id",
            F.coalesce(F.col("agency_id"), F.col("listing_agency_id")),
        )
        .drop("listing_agent_id", "listing_agency_id")
    )

    # Enrich with agency suburb/lga via a left join on agencies
    agency_geo = agencies.select(
        F.col("agency_id").alias("ag_agency_id"),
        F.col("suburb").alias("suburb"),
        F.col("lga").alias("lga"),
    )

    joined = joined.join(
        F.broadcast(agency_geo),
        joined["agency_id"] == agency_geo["ag_agency_id"],
        how="left",
    ).drop("ag_agency_id")

    # Coalesce suburb from listing if agency didn't provide one
    joined = joined.withColumn(
        "suburb",
        F.coalesce(F.col("suburb"), F.col("listing_suburb")),
    ).drop("listing_suburb", "listing_postcode")

    # Price delta metrics
    joined = (
        joined
        .withColumn(
            "price_delta_abs",
            F.col("final_price") - F.col("list_price"),
        )
        .withColumn(
            "price_delta_pct",
            (F.col("final_price") - F.col("list_price")) / F.col("list_price") * 100,
        )
        .withColumn(
            "is_above_list",
            F.col("price_delta_pct") > 0,
        )
    )

    # Temporal dimensions
    joined = (
        joined
        .withColumn(
            "year_month",
            F.date_format(F.col("settlement_date"), "yyyy-MM"),
        )
        .withColumn(
            "settlement_year",
            F.year(F.col("settlement_date")),
        )
        .withColumn(
            "settlement_quarter",
            F.concat(
                F.year(F.col("settlement_date")).cast("string"),
                F.lit("-Q"),
                F.quarter(F.col("settlement_date")).cast("string"),
            ),
        )
    )

    return joined
