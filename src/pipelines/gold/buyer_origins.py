# Databricks notebook source
import dlt
from pyspark.sql import functions as F
from pyspark.sql.window import Window


@dlt.table(
    name="gold_buyer_origins",
    comment=(
        "Buyer origin analysis by purchaser state and postcode, "
        "cross-referenced with destination suburb and lga. "
        "Includes intra-state, interstate and overseas breakdowns."
    ),
)
def gold_buyer_origins():
    silver = dlt.read("silver_listing_transactions")

    # Queensland is the destination market; tag each transaction's buyer origin
    with_origin_type = silver.withColumn(
        "buyer_origin_type",
        F.when(
            F.upper(F.col("purchaser_state")) == "QLD",
            F.lit("intra_state"),
        )
        .when(
            F.col("purchaser_state").isin("NSW", "VIC", "SA", "WA", "TAS", "ACT", "NT"),
            F.lit("interstate"),
        )
        .when(
            F.col("purchaser_state").isNull() | (F.trim(F.col("purchaser_state")) == ""),
            F.lit("unknown"),
        )
        .otherwise(F.lit("overseas")),
    )

    # Aggregate: origin postcode x destination suburb/lga x month
    origin_detail = (
        with_origin_type
        .groupBy(
            "purchaser_state",
            "purchaser_postcode",
            "suburb",
            "lga",
            "property_type",
            "transaction_type",
            "buyer_origin_type",
            "year_month",
        )
        .agg(
            F.count("*").alias("buyer_count"),
            F.expr("percentile_approx(final_price, 0.5)").alias("median_purchase_price"),
            F.expr("percentile_approx(price_delta_pct, 0.5)").alias("median_price_delta_pct"),
            F.expr("percentile_approx(days_on_market, 0.5)").alias("median_days_on_market"),
            (F.sum(F.col("finance_flag").cast("int")) / F.count("*") * 100).alias("finance_share_pct"),
        )
    )

    return origin_detail


@dlt.table(
    name="gold_buyer_origin_summary",
    comment=(
        "High-level buyer origin summary at lga x origin_type x month grain. "
        "Useful for migration trend dashboards and regional demand analysis."
    ),
)
def gold_buyer_origin_summary():
    silver = dlt.read("silver_listing_transactions")

    with_origin_type = silver.withColumn(
        "buyer_origin_type",
        F.when(
            F.upper(F.col("purchaser_state")) == "QLD",
            F.lit("intra_state"),
        )
        .when(
            F.col("purchaser_state").isin("NSW", "VIC", "SA", "WA", "TAS", "ACT", "NT"),
            F.lit("interstate"),
        )
        .when(
            F.col("purchaser_state").isNull() | (F.trim(F.col("purchaser_state")) == ""),
            F.lit("unknown"),
        )
        .otherwise(F.lit("overseas")),
    )

    summary = (
        with_origin_type
        .groupBy(
            "lga",
            "property_type",
            "buyer_origin_type",
            "year_month",
        )
        .agg(
            F.count("*").alias("transaction_count"),
            F.expr("percentile_approx(final_price, 0.5)").alias("median_purchase_price"),
        )
    )

    # Compute share of each origin type within lga x property_type x year_month
    total_window = Window.partitionBy("lga", "property_type", "year_month")

    return summary.withColumn(
        "origin_share_pct",
        F.col("transaction_count") / F.sum("transaction_count").over(total_window) * 100,
    )
