# Databricks notebook source
import dlt
from pyspark.sql import functions as F
from pyspark.sql.window import Window


@dlt.table(
    name="gold_agency_metrics",
    comment=(
        "Per-agency monthly metrics with peer percentile bands. "
        "Peer comparison is scoped to agencies in the same lga, property_type and year_month."
    ),
)
def gold_agency_metrics():
    silver = dlt.read("silver_listing_transactions")

    agency_monthly = (
        silver
        .groupBy(
            "agency_id",
            "lga",
            "suburb",
            "property_type",
            "transaction_type",
            "year_month",
        )
        .agg(
            F.count("*").alias("transaction_count"),
            F.countDistinct("agent_id").alias("active_agent_count"),
            F.expr("percentile_approx(price_delta_pct, 0.5)").alias("median_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.25)").alias("p25_price_delta_pct"),
            F.expr("percentile_approx(price_delta_pct, 0.75)").alias("p75_price_delta_pct"),
            F.expr("percentile_approx(days_on_market, 0.5)").alias("median_days_on_market"),
            F.expr("percentile_approx(days_on_market, 0.25)").alias("p25_dom"),
            F.expr("percentile_approx(days_on_market, 0.75)").alias("p75_dom"),
            F.expr("percentile_approx(final_price, 0.5)").alias("median_sale_price"),
            F.expr("percentile_approx(list_price, 0.5)").alias("median_list_price"),
            F.sum(F.col("finance_flag").cast("int")).alias("financed_count"),
            F.countDistinct("suburb").alias("suburb_count"),
        )
        .withColumn(
            "finance_share_pct",
            F.col("financed_count") / F.col("transaction_count") * 100,
        )
        .withColumn(
            "avg_transactions_per_agent",
            F.col("transaction_count") / F.col("active_agent_count"),
        )
    )

    # Peer window: agencies competing in the same market segment and period
    peer_window = Window.partitionBy("lga", "property_type", "year_month")

    return (
        agency_monthly
        .withColumn(
            "peer_percentile_tom",
            F.percent_rank().over(
                peer_window.orderBy(F.col("median_days_on_market").asc())
            ),
        )
        .withColumn(
            "peer_percentile_price_delta",
            F.percent_rank().over(
                peer_window.orderBy(F.col("median_price_delta_pct").asc())
            ),
        )
        .withColumn(
            "peer_percentile_volume",
            F.percent_rank().over(
                peer_window.orderBy(F.col("transaction_count").asc())
            ),
        )
        # Count of distinct agencies in the peer group for context
        .withColumn(
            "peer_count",
            F.count("agency_id").over(peer_window),
        )
    )
