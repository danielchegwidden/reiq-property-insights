# Databricks notebook source
import dlt
from pyspark.sql import functions as F
from pyspark.sql.window import Window


@dlt.table(
    name="gold_appraisal_trends",
    comment="Monthly appraisal volume trends by agency, suburb, lga and appraisal type with MoM change.",
)
def gold_appraisal_trends():
    appraisals = dlt.read("bronze_appraisals")

    appraisals_with_ym = appraisals.withColumn(
        "year_month",
        F.date_format(F.col("request_date"), "yyyy-MM"),
    )

    monthly = (
        appraisals_with_ym
        .groupBy("agency_id", "suburb", "lga", "appraisal_type", "year_month")
        .agg(F.count("*").alias("appraisal_count"))
    )

    mom_window = (
        Window
        .partitionBy("agency_id", "suburb", "lga", "appraisal_type")
        .orderBy("year_month")
    )

    return (
        monthly
        .withColumn("prev_month_count", F.lag("appraisal_count", 1).over(mom_window))
        .withColumn(
            "mom_change_pct",
            F.when(
                F.col("prev_month_count").isNotNull() & (F.col("prev_month_count") > 0),
                (F.col("appraisal_count") - F.col("prev_month_count")) / F.col("prev_month_count") * 100,
            ).otherwise(F.lit(None).cast("double")),
        )
        .withColumn(
            "rolling_3m_avg",
            F.avg("appraisal_count").over(mom_window.rowsBetween(-2, 0)),
        )
    )
