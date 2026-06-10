# Databricks notebook source
import dlt
from pyspark.sql import functions as F


@dlt.table(
    name="gold_market_monthly",
    comment=(
        "Monthly market aggregates by suburb, lga, property type and transaction type. "
        "Includes price delta percentiles, days-on-market percentiles, and buyer finance share."
    ),
)
def gold_market_monthly():
    silver = dlt.read("silver_listing_transactions")

    return (
        silver
        .groupBy(
            "suburb",
            "lga",
            "property_type",
            "transaction_type",
            "year_month",
        )
        .agg(
            F.count("*").alias("transaction_count"),
            F.expr("percentile_approx(price_delta_pct, 0.5)").alias("median_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.25)").alias("p25_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.75)").alias("p75_price_delta_pct"),
            F.expr("percentile_approx(days_on_market, 0.5)").alias("median_days_on_market"),
            F.expr("percentile_approx(days_on_market, 0.25)").alias("p25_dom"),
            F.expr("percentile_approx(days_on_market, 0.75)").alias("p75_dom"),
            F.expr("percentile_approx(final_price, 0.5)").alias("median_sale_price"),
            F.expr("percentile_approx(list_price, 0.5)").alias("median_list_price"),
            (
                F.sum(F.col("finance_flag").cast("int")) / F.count("*") * 100
            ).alias("finance_share_pct"),
        )
    )


@dlt.table(
    name="gold_media_summary",
    comment=(
        "Quarterly market summary at lga x property_type grain, "
        "suitable for media and public reporting — no agent or agency identifiers."
    ),
)
def gold_media_summary():
    silver = dlt.read("silver_listing_transactions")

    return (
        silver
        .groupBy(
            "lga",
            "property_type",
            "settlement_quarter",
        )
        .agg(
            F.count("*").alias("transaction_count"),
            F.expr("percentile_approx(price_delta_pct, 0.5)").alias("median_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.25)").alias("p25_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.75)").alias("p75_price_delta_pct"),
            F.expr("percentile_approx(days_on_market, 0.5)").alias("median_days_on_market"),
            F.expr("percentile_approx(final_price, 0.5)").alias("median_sale_price"),
            F.expr("percentile_approx(list_price, 0.5)").alias("median_list_price"),
            (
                F.sum(F.col("finance_flag").cast("int")) / F.count("*") * 100
            ).alias("finance_share_pct"),
            F.countDistinct("suburb").alias("suburb_count"),
        )
    )
