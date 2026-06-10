import uuid
import random
from datetime import date, timedelta

import pandas as pd
from faker import Faker

QLD_SUBURBS = [
    {"suburb": "Paddington", "postcode": "4064", "lga": "Brisbane City"},
    {"suburb": "New Farm", "postcode": "4005", "lga": "Brisbane City"},
    {"suburb": "Fortitude Valley", "postcode": "4006", "lga": "Brisbane City"},
    {"suburb": "Ascot", "postcode": "4007", "lga": "Brisbane City"},
    {"suburb": "Bulimba", "postcode": "4171", "lga": "Brisbane City"},
    {"suburb": "West End", "postcode": "4101", "lga": "Brisbane City"},
    {"suburb": "Indooroopilly", "postcode": "4068", "lga": "Brisbane City"},
    {"suburb": "Carindale", "postcode": "4152", "lga": "Brisbane City"},
    {"suburb": "Chermside", "postcode": "4032", "lga": "Brisbane City"},
    {"suburb": "Sunnybank", "postcode": "4109", "lga": "Brisbane City"},
    {"suburb": "Surfers Paradise", "postcode": "4217", "lga": "Gold Coast City"},
    {"suburb": "Broadbeach", "postcode": "4218", "lga": "Gold Coast City"},
    {"suburb": "Burleigh Heads", "postcode": "4220", "lga": "Gold Coast City"},
    {"suburb": "Robina", "postcode": "4226", "lga": "Gold Coast City"},
    {"suburb": "Southport", "postcode": "4215", "lga": "Gold Coast City"},
    {"suburb": "Noosa Heads", "postcode": "4567", "lga": "Noosa"},
    {"suburb": "Maroochydore", "postcode": "4558", "lga": "Sunshine Coast"},
    {"suburb": "Caloundra", "postcode": "4551", "lga": "Sunshine Coast"},
    {"suburb": "Buderim", "postcode": "4556", "lga": "Sunshine Coast"},
    {"suburb": "Cairns City", "postcode": "4870", "lga": "Cairns"},
    {"suburb": "Smithfield", "postcode": "4878", "lga": "Cairns"},
    {"suburb": "Townsville City", "postcode": "4810", "lga": "Townsville City"},
    {"suburb": "Kirwan", "postcode": "4817", "lga": "Townsville City"},
    {"suburb": "Toowoomba City", "postcode": "4350", "lga": "Toowoomba"},
    {"suburb": "Ipswich", "postcode": "4305", "lga": "Ipswich City"},
    {"suburb": "Springfield", "postcode": "4300", "lga": "Ipswich City"},
]

AGENCY_SUFFIXES = [
    "Real Estate",
    "Property Group",
    "Realty",
    "Property",
]

MEMBERSHIP_TIERS = ["Principal", "Associate", "Affiliate"]
MEMBERSHIP_WEIGHTS = [0.30, 0.50, 0.20]


def generate_agencies(seed: int = 42, n: int = 50) -> pd.DataFrame:
    fake = Faker("en_AU")
    Faker.seed(seed)
    random.seed(seed)

    records = []
    base_date = date(2026, 6, 8)

    for i in range(n):
        suburb_info = random.choice(QLD_SUBURBS)
        suburb = suburb_info["suburb"]
        postcode = suburb_info["postcode"]
        lga = suburb_info["lga"]

        last_name = fake.last_name()
        # Occasionally use "First National [suburb]" naming
        if random.random() < 0.15:
            agency_name = f"First National {suburb}"
        else:
            suffix = random.choice(AGENCY_SUFFIXES)
            agency_name = f"{last_name} {suffix}"

        principal_name = fake.name()
        street_address = fake.street_address()
        address = f"{street_address}, {suburb} QLD {postcode}"

        years_ago = random.randint(1, 25)
        member_since = base_date - timedelta(days=years_ago * 365 + random.randint(0, 364))

        tier = random.choices(MEMBERSHIP_TIERS, weights=MEMBERSHIP_WEIGHTS, k=1)[0]

        records.append(
            {
                "agency_id": str(uuid.uuid4()),
                "agency_name": agency_name,
                "principal_name": principal_name,
                "address": address,
                "suburb": suburb,
                "postcode": postcode,
                "lga": lga,
                "reiq_member_since": member_since,
                "membership_tier": tier,
                "_ingested_at": pd.Timestamp.now(),
            }
        )

    return pd.DataFrame(records)
