import uuid
import random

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

# Approximate base coordinates per LGA
LGA_COORDS = {
    "Brisbane City": (-27.4, 153.0),
    "Gold Coast City": (-28.0, 153.4),
    "Noosa": (-26.4, 153.0),
    "Sunshine Coast": (-26.6, 153.1),
    "Cairns": (-16.9, 145.8),
    "Townsville City": (-19.3, 146.8),
    "Toowoomba": (-27.6, 151.9),
    "Ipswich City": (-27.6, 152.8),
}

PROPERTY_TYPES = ["residential", "rural", "commercial"]
PROPERTY_WEIGHTS = [0.70, 0.10, 0.20]


def generate_properties(seed: int = 42, n: int = 10000) -> pd.DataFrame:
    fake = Faker("en_AU")
    Faker.seed(seed)
    random.seed(seed)

    records = []

    for _ in range(n):
        suburb_info = random.choice(QLD_SUBURBS)
        suburb = suburb_info["suburb"]
        postcode = suburb_info["postcode"]
        lga = suburb_info["lga"]

        sa2_code = f"{postcode}01"

        base_lat, base_lon = LGA_COORDS.get(lga, (-27.4, 153.0))
        latitude = round(base_lat + random.uniform(-0.05, 0.05), 6)
        longitude = round(base_lon + random.uniform(-0.05, 0.05), 6)

        property_type = random.choices(PROPERTY_TYPES, weights=PROPERTY_WEIGHTS, k=1)[0]

        if property_type == "residential":
            bedrooms = random.randint(1, 5)
            bathrooms = random.randint(1, 3)
            land_area_sqm = random.randint(300, 800)
        elif property_type == "rural":
            bedrooms = None
            bathrooms = None
            land_area_sqm = random.randint(5000, 500000)
        else:  # commercial
            bedrooms = None
            bathrooms = None
            land_area_sqm = random.randint(200, 2000)

        records.append(
            {
                "property_id": str(uuid.uuid4()),
                "address_line1": fake.street_address(),
                "suburb": suburb,
                "postcode": postcode,
                "lga": lga,
                "sa2_code": sa2_code,
                "latitude": latitude,
                "longitude": longitude,
                "property_type": property_type,
                "bedrooms": bedrooms,
                "bathrooms": bathrooms,
                "land_area_sqm": land_area_sqm,
                "_ingested_at": pd.Timestamp.now(),
            }
        )

    return pd.DataFrame(records)
