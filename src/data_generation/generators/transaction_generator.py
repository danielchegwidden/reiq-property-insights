import uuid
import random
import math
from datetime import date, timedelta
from typing import Optional

import pandas as pd

# Suburb tier classification for days-on-market
INNER_BRISBANE_LGAS = {"Brisbane City"}
REGIONAL_LGAS = {"Cairns", "Townsville City", "Toowoomba", "Ipswich City"}

INNER_BRISBANE_SUBURBS = {"Paddington", "New Farm", "Ascot", "Bulimba", "Fortitude Valley"}

# QLD postcodes for purchaser address generation
QLD_POSTCODES = [
    "4064", "4005", "4006", "4007", "4171", "4101", "4068", "4152", "4032", "4109",
    "4217", "4218", "4220", "4226", "4215", "4567", "4558", "4551", "4556",
    "4870", "4878", "4810", "4817", "4350", "4305", "4300",
]

INTERSTATE_POSTCODES = {
    "NSW": "2000",
    "VIC": "3000",
    "SA": "5000",
    "WA": "6000",
    "TAS": "7000",
    "NT": "0800",
    "ACT": "2600",
}

PURCHASER_STATES = ["QLD", "NSW", "VIC", "SA/WA/TAS/NT/ACT", "OVERSEAS"]
PURCHASER_STATE_WEIGHTS = [0.70, 0.12, 0.08, 0.05, 0.05]

# Price delta means (%) by property_type and year
PRICE_DELTA_MEANS = {
    "residential_sale":  {2023: -2.0, 2024: 1.0, 2025: 3.0, 2026: 2.0},
    "residential_pm":    {2023:  2.0, 2024: 6.0, 2025: 5.0, 2026: 4.0},
    "rural_sale":        {2023: -1.0, 2024: 1.0, 2025: 2.0, 2026: 1.0},
    "commercial_sale":   {2023: -3.0, 2024: -1.0, 2025: 1.0, 2026: 2.0},
    "commercial_lease":  {2023:  1.0, 2024: 3.0, 2025: 4.0, 2026: 3.0},
    "buyers_agency":     {2023: -2.0, 2024: 1.0, 2025: 3.0, 2026: 2.0},
}

TRANSACTION_TYPE_MAP = {
    "residential_sale": "sale",
    "residential_pm": "rental",
    "rural_sale": "sale",
    "commercial_sale": "sale",
    "commercial_lease": "lease",
    "buyers_agency": "sale",
}

# Finance rates by listing type
FINANCE_RATES = {
    "residential_sale": 0.68,
    "commercial_sale": 0.40,
    "commercial_lease": 0.40,
    "buyers_agency": 0.10,
    "rural_sale": 0.50,
    "residential_pm": 0.0,
}


def _dom_sample(suburb: str, lga: str) -> int:
    """Sample days on market using lognormal distribution based on suburb tier."""
    if suburb in INNER_BRISBANE_SUBURBS or lga == "Brisbane City":
        # Median ~20 days
        raw = math.exp(random.gauss(3.0, 0.5))
    elif lga in REGIONAL_LGAS:
        # Median ~45 days
        raw = math.exp(random.gauss(3.8, 0.6))
    else:
        # Mid-tier: median ~30 days
        raw = math.exp(random.gauss(3.4, 0.55))
    return max(1, int(raw))


def _price_delta_pct(listing_type: str, list_date: date) -> float:
    year = list_date.year
    means = PRICE_DELTA_MEANS.get(listing_type, PRICE_DELTA_MEANS["residential_sale"])
    mean = means.get(year, 1.0)
    return random.gauss(mean, 4.0)


def _purchaser_postcode(state_group: str) -> str:
    if state_group == "QLD":
        return random.choice(QLD_POSTCODES)
    elif state_group == "NSW":
        return "2000"
    elif state_group == "VIC":
        return "3000"
    elif state_group == "SA/WA/TAS/NT/ACT":
        return random.choice(["5000", "6000", "7000", "0800", "2600"])
    else:
        return "OVERSEAS"


def generate_transactions(listings: pd.DataFrame, seed: int = 42) -> pd.DataFrame:
    random.seed(seed)

    settled = listings[listings["status"] == "settled"].copy()

    records = []

    for _, listing in settled.iterrows():
        listing_id = listing["listing_id"]
        agent_id = listing["agent_id"]
        agency_id = listing["agency_id"]
        listing_type = listing["property_type"]
        list_price = listing["list_price"]
        list_date = listing["list_date"]
        suburb = listing["suburb"]
        lga = listing["lga"]

        # Convert list_date to Python date if needed
        if hasattr(list_date, "date"):
            list_date = list_date.date()
        elif isinstance(list_date, str):
            list_date = date.fromisoformat(list_date)

        dom = _dom_sample(suburb, lga)

        delta_pct = _price_delta_pct(listing_type, list_date)
        final_price = round(list_price * (1 + delta_pct / 100), -3)
        final_price = max(final_price, 1000)  # floor

        settlement_lag = random.randint(30, 45)
        settlement_date = list_date + timedelta(days=dom + settlement_lag)

        transaction_type = TRANSACTION_TYPE_MAP.get(listing_type, "sale")

        finance_rate = FINANCE_RATES.get(listing_type, 0.0)
        finance_flag = random.random() < finance_rate
        finance_amount = round(final_price * 0.70, -3) if finance_flag else None

        state_group = random.choices(PURCHASER_STATES, weights=PURCHASER_STATE_WEIGHTS, k=1)[0]
        purchaser_state = state_group if state_group not in ("SA/WA/TAS/NT/ACT",) else random.choice(["SA", "WA", "TAS", "NT", "ACT"])
        purchaser_postcode = _purchaser_postcode(state_group)

        records.append(
            {
                "transaction_id": str(uuid.uuid4()),
                "listing_id": listing_id,
                "agent_id": agent_id,
                "agency_id": agency_id,
                "final_price": final_price,
                "settlement_date": settlement_date,
                "days_on_market": dom,
                "finance_flag": finance_flag,
                "finance_amount": finance_amount,
                "purchaser_postcode": purchaser_postcode,
                "purchaser_state": purchaser_state,
                "transaction_type": transaction_type,
                "_ingested_at": pd.Timestamp.now(),
            }
        )

    return pd.DataFrame(records)
