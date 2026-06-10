import uuid
import random
from datetime import date, timedelta

import pandas as pd
from faker import Faker


MEMBERSHIP_STATUSES = ["active", "lapsed", "none"]
MEMBERSHIP_WEIGHTS = [0.80, 0.10, 0.10]


def _make_agency_domain(agency_name: str) -> str:
    """Convert agency name to a plausible email domain."""
    clean = agency_name.lower()
    for ch in [" ", "'", ".", ",", "&"]:
        clean = clean.replace(ch, "")
    return f"{clean}.com.au"


def generate_agents(agencies: pd.DataFrame, seed: int = 42) -> pd.DataFrame:
    fake = Faker("en_AU")
    Faker.seed(seed)
    random.seed(seed)

    base_date = date(2026, 6, 8)
    records = []

    for _, agency in agencies.iterrows():
        agency_id = agency["agency_id"]
        agency_name = agency["agency_name"]
        domain = _make_agency_domain(agency_name)

        n_agents = random.randint(3, 15)

        for _ in range(n_agents):
            first_name = fake.first_name()
            last_name = fake.last_name()
            agent_name = f"{first_name} {last_name}"

            status = random.choices(MEMBERSHIP_STATUSES, weights=MEMBERSHIP_WEIGHTS, k=1)[0]

            if status in ("active", "lapsed"):
                member_id = f"REIQ-{random.randint(100000, 999999)}"
            else:
                member_id = None

            license_year = random.randint(2005, 2024)
            license_number = f"QLD-{license_year}-{random.randint(10000, 99999)}"

            email_local = f"{first_name.lower()}.{last_name.lower()}"
            # Remove non-alpha chars
            email_local = "".join(c for c in email_local if c.isalnum() or c == ".")
            email = f"{email_local}@{domain}"

            years_ago = random.randint(0, 15)
            join_date = base_date - timedelta(days=years_ago * 365 + random.randint(0, 364))

            records.append(
                {
                    "agent_id": str(uuid.uuid4()),
                    "agent_name": agent_name,
                    "agency_id": agency_id,
                    "reiq_member_id": member_id,
                    "membership_status": status,
                    "license_number": license_number,
                    "email": email,
                    "join_date": join_date,
                    "_ingested_at": pd.Timestamp.now(),
                }
            )

    return pd.DataFrame(records)
