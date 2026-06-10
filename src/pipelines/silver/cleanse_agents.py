# Databricks notebook source
import dlt
from pyspark.sql import functions as F


@dlt.table(
    name="silver_agents",
    comment="Cleansed agent records with normalised email and REIQ membership status",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect_or_drop("valid_agent_id", "agent_id IS NOT NULL")
@dlt.expect("valid_email", "email IS NOT NULL AND email LIKE '%@%'")
def silver_agents():
    agents = dlt.read("bronze_agents")

    return (
        agents
        # Normalise email to lowercase
        .withColumn("email", F.lower(F.trim(F.col("email"))))
        # Derive reiq_status from membership_status field
        .withColumn(
            "reiq_status",
            F.when(
                F.lower(F.col("membership_status")) == "active",
                F.lit("active"),
            )
            .when(
                F.lower(F.col("membership_status")).isin("expired", "lapsed", "suspended"),
                F.lit("lapsed"),
            )
            .otherwise(F.lit("none")),
        )
        # Boolean flag for current active REIQ membership
        .withColumn(
            "is_reiq_member",
            F.col("reiq_status") == "active",
        )
        .withColumn("full_name", F.initcap(F.trim(F.col("agent_name"))))
    )
