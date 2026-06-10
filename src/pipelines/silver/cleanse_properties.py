# Databricks notebook source
import dlt
from pyspark.sql import functions as F
from pyspark.sql.types import StringType, DoubleType, StructType, StructField

# suburb -> (lat, lon, tier) mapping for Queensland property market segmentation
SUBURB_GEO = {
    "Paddington": (-27.460, 152.993, "inner_brisbane"),
    "New Farm": (-27.462, 153.047, "inner_brisbane"),
    "Fortitude Valley": (-27.455, 153.033, "inner_brisbane"),
    "Ascot": (-27.433, 153.064, "inner_brisbane"),
    "Bulimba": (-27.452, 153.058, "inner_brisbane"),
    "West End": (-27.479, 153.008, "inner_brisbane"),
    "Indooroopilly": (-27.497, 152.973, "brisbane_metro"),
    "Carindale": (-27.497, 153.102, "brisbane_metro"),
    "Chermside": (-27.388, 153.033, "brisbane_metro"),
    "Sunnybank": (-27.567, 153.049, "brisbane_metro"),
    "Surfers Paradise": (-28.001, 153.431, "gold_coast"),
    "Broadbeach": (-28.027, 153.432, "gold_coast"),
    "Burleigh Heads": (-28.092, 153.454, "gold_coast"),
    "Robina": (-28.074, 153.378, "gold_coast"),
    "Southport": (-27.968, 153.401, "gold_coast"),
    "Noosa Heads": (-26.392, 153.089, "sunshine_coast"),
    "Maroochydore": (-26.654, 153.103, "sunshine_coast"),
    "Caloundra": (-26.797, 153.134, "sunshine_coast"),
    "Buderim": (-26.683, 153.051, "sunshine_coast"),
    "Cairns City": (-16.921, 145.778, "regional"),
    "Smithfield": (-16.851, 145.702, "regional"),
    "Townsville City": (-19.258, 146.816, "regional"),
    "Kirwan": (-19.303, 146.767, "regional"),
    "Toowoomba City": (-27.561, 151.954, "regional"),
    "Ipswich": (-27.614, 152.760, "regional"),
    "Springfield": (-27.657, 152.915, "regional"),
}

# Build a broadcast-friendly lookup DataFrame from the mapping dict
_geo_rows = [
    (suburb, lat, lon, tier)
    for suburb, (lat, lon, tier) in SUBURB_GEO.items()
]

_geo_schema = StructType([
    StructField("suburb_key", StringType(), False),
    StructField("latitude", DoubleType(), True),
    StructField("longitude", DoubleType(), True),
    StructField("property_tier", StringType(), True),
])


@dlt.table(
    name="silver_properties",
    comment="Cleansed property records with geocoordinates and tier classification",
    table_properties={"delta.enableChangeDataFeed": "true"},
)
@dlt.expect_or_drop("valid_listing_id", "listing_id IS NOT NULL")
@dlt.expect_or_drop("valid_suburb", "suburb IS NOT NULL")
def silver_properties():
    listings = dlt.read("bronze_listings")

    # Normalise suburb: strip whitespace, apply title case
    listings = listings.withColumn(
        "suburb",
        F.initcap(F.trim(F.col("suburb"))),
    )

    # Build the geo lookup as a small broadcast DataFrame
    geo_df = spark.createDataFrame(_geo_rows, schema=_geo_schema)

    enriched = listings.join(
        F.broadcast(geo_df),
        listings["suburb"] == geo_df["suburb_key"],
        how="left",
    ).drop("suburb_key")

    # Fill defaults for suburbs not in the mapping
    enriched = (
        enriched
        .withColumn("latitude", F.coalesce(F.col("latitude"), F.lit(None).cast(DoubleType())))
        .withColumn("longitude", F.coalesce(F.col("longitude"), F.lit(None).cast(DoubleType())))
        .withColumn(
            "property_tier",
            F.coalesce(F.col("property_tier"), F.lit("rural")),
        )
        # Derive a simplified SA2 name from postcode for cases outside the mapping
        .withColumn(
            "sa2_name",
            F.coalesce(
                F.col("suburb"),
                F.concat(F.lit("Postcode-"), F.col("postcode").cast(StringType())),
            ),
        )
    )

    return enriched
