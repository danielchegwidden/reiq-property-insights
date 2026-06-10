import uuid
import random
from datetime import date, timedelta

import pandas as pd

# Suburb price tiers for residential_sale
INNER_BRISBANE = {"Paddington", "New Farm", "Ascot", "Bulimba", "Fortitude Valley"}
MID_BRISBANE = {"Indooroopilly", "Carindale", "Chermside", "Sunnybank", "West End"}
GOLD_COAST = {"Surfers Paradise", "Broadbeach", "Burleigh Heads", "Robina", "Southport"}
SUNSHINE_COAST = {"Noosa Heads", "Maroochydore", "Caloundra", "Buderim"}
REGIONAL = {"Cairns City", "Smithfield", "Townsville City", "Kirwan", "Toowoomba City", "Ipswich", "Springfield"}

LISTING_PROPERTY_TYPES = [
    "residential_sale",
    "residential_pm",
    "rural_sale",
    "commercial_sale",
    "commercial_lease",
    "buyers_agency",
]
LISTING_TYPE_WEIGHTS = [0.40, 0.20, 0.10, 0.15, 0.10, 0.05]

LISTING_STATUSES = ["active", "settled"]
LISTING_STATUS_WEIGHTS = [0.15, 0.85]


def _residential_price(suburb: str) -> float:
    if suburb in INNER_BRISBANE:
        return random.uniform(800_000, 2_500_000)
    elif suburb in MID_BRISBANE:
        return random.uniform(550_000, 1_200_000)
    elif suburb in GOLD_COAST:
        return random.uniform(600_000, 1_800_000)
    elif suburb in SUNSHINE_COAST:
        return random.uniform(650_000, 1_500_000)
    else:
        return random.uniform(350_000, 700_000)


def _list_price(listing_type: str, suburb: str) -> float:
    if listing_type == "residential_sale":
        return round(_residential_price(suburb), -3)
    elif listing_type == "residential_pm":
        # Weekly rent
        return round(random.uniform(400, 3500), 0)
    elif listing_type == "rural_sale":
        return round(random.uniform(500_000, 5_000_000), -3)
    elif listing_type == "commercial_sale":
        return round(random.uniform(500_000, 8_000_000), -3)
    elif listing_type == "commercial_lease":
        # Weekly rent
        return round(random.uniform(400, 3500), 0)
    elif listing_type == "buyers_agency":
        return round(_residential_price(suburb), -3)
    else:
        return round(random.uniform(350_000, 700_000), -3)


def generate_listings(
    properties: pd.DataFrame,
    agents: pd.DataFrame,
    agencies: pd.DataFrame,
    seed: int = 42,
    n: int = 8000,
) -> pd.DataFrame:
    random.seed(seed)

    agent_ids = agents["agent_id"].tolist()
    agency_ids = agents["agency_id"].tolist()  # parallel to agent_ids

    end_date = date(2026, 6, 8)
    start_date = end_date - timedelta(days=36 * 30)
    date_range_days = (end_date - start_date).days

    property_rows = properties.to_dict("records")
    n_properties = len(property_rows)

    records = []

    for _ in range(n):
        prop = property_rows[random.randint(0, n_properties - 1)]
        agent_idx = random.randint(0, len(agent_ids) - 1)
        agent_id = agent_ids[agent_idx]
        agency_id = agency_ids[agent_idx]

        listing_type = random.choices(LISTING_PROPERTY_TYPES, weights=LISTING_TYPE_WEIGHTS, k=1)[0]

        suburb = prop["suburb"]
        postcode = prop["postcode"]
        lga = prop["lga"]

        list_price = _list_price(listing_type, suburb)

        days_offset = random.randint(0, date_range_days)
        list_date = start_date + timedelta(days=days_offset)

        status = random.choices(LISTING_STATUSES, weights=LISTING_STATUS_WEIGHTS, k=1)[0]

        records.append(
            {
                "listing_id": str(uuid.uuid4()),
                "agent_id": agent_id,
                "agency_id": agency_id,
                "property_id": prop["property_id"],
                "list_price": list_price,
                "list_date": list_date,
                "property_type": listing_type,
                "suburb": suburb,
                "postcode": postcode,
                "lga": lga,
                "status": status,
                "_ingested_at": pd.Timestamp.now(),
            }
        )

    return pd.DataFrame(records)
