import argparse
import sys
import os
import inspect

# __file__ is unavailable when Databricks exec()s the script; use inspect instead
try:
    _src_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
except NameError:
    _src_dir = os.path.dirname(os.path.dirname(os.path.abspath(
        inspect.getfile(inspect.currentframe())
    )))
sys.path.insert(0, _src_dir)

from pyspark.sql import SparkSession
from common.catalog import get_spark
from data_generation.generators.agency_generator import generate_agencies
from data_generation.generators.agent_generator import generate_agents
from data_generation.generators.property_generator import generate_properties
from data_generation.generators.listing_generator import generate_listings
from data_generation.generators.transaction_generator import generate_transactions
from data_generation.generators.appraisal_generator import generate_appraisals


def main():
    parser = argparse.ArgumentParser(description="Generate REIQ synthetic data")
    parser.add_argument("--catalog", required=True, help="Unity Catalog name")
    parser.add_argument("--schema", default="reiq_property_insights", help="Schema prefix")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    parser.add_argument("--reset", action="store_true", help="Drop and recreate tables")
    args = parser.parse_args()

    spark = get_spark()
    bronze_schema = f"{args.schema}_bronze"

    print(f"Generating REIQ synthetic data → {args.catalog}.{bronze_schema}")

    agencies = generate_agencies(seed=args.seed)
    agents = generate_agents(agencies=agencies, seed=args.seed)
    properties = generate_properties(seed=args.seed)
    listings = generate_listings(properties=properties, agents=agents, agencies=agencies, seed=args.seed)
    transactions = generate_transactions(listings=listings, seed=args.seed)
    appraisals = generate_appraisals(agents=agents, agencies=agencies, properties=properties, seed=args.seed)

    def write_table(df_pandas, table_name):
        full_name = f"`{args.catalog}`.`{bronze_schema}`.`{table_name}`"
        spark_df = spark.createDataFrame(df_pandas)
        spark_df.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(full_name)
        print(f"  ✓ {full_name}: {len(df_pandas):,} rows")

    write_table(agencies, "bronze_agencies")
    write_table(agents, "bronze_agents")
    write_table(properties, "bronze_properties")
    write_table(listings, "bronze_listings")
    write_table(transactions, "bronze_transactions")
    write_table(appraisals, "bronze_appraisals")

    print("Data generation complete.")


if __name__ == "__main__":
    main()
