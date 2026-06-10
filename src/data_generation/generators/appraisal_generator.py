import uuid
import random
from datetime import date, timedelta

import pandas as pd

APPRAISAL_TYPES = ["rental", "sale"]
APPRAISAL_TYPE_WEIGHTS = [0.80, 0.20]

# Month weights: peaks in Q1 (Jan-Mar) and mid-year (Jun-Jul)
MONTH_WEIGHTS = [
    1.4,  # Jan
    1.3,  # Feb
    1.3,  # Mar
    0.9,  # Apr
    0.8,  # May
    1.2,  # Jun
    1.2,  # Jul
    0.9,  # Aug
    0.9,  # Sep
    0.8,  # Oct
    0.8,  # Nov
    0.7,  # Dec
]


def generate_appraisals(
    agents: pd.DataFrame,
    agencies: pd.DataFrame,
    properties: pd.DataFrame,
    seed: int = 42,
    n: int = 3000,
) -> pd.DataFrame:
    random.seed(seed)

    end_date = date(2026, 6, 8)
    start_date = end_date - timedelta(days=36 * 30)

    # Build agent list with agency suburb info for weighting
    # Larger agencies (more agents) get proportionally more appraisals
    agency_agent_count = agents.groupby("agency_id").size().to_dict()

    # Merge agents with agency suburb info
    agent_agency = agents[["agent_id", "agency_id"]].merge(
        agencies[["agency_id", "suburb", "postcode", "lga"]],
        on="agency_id",
        how="left",
    )

    # Build weighted agent pool based on agency size
    agent_rows = agent_agency.to_dict("records")
    agent_weights = [
        agency_agent_count.get(row["agency_id"], 1) for row in agent_rows
    ]

    property_rows = properties[["property_id", "suburb", "postcode", "lga"]].to_dict("records")
    n_properties = len(property_rows)

    # Pre-compute all dates proportionally using month weights
    # Generate a pool of candidate dates over the 36-month window
    all_candidate_dates = []
    current = start_date
    while current <= end_date:
        month_idx = current.month - 1
        weight = MONTH_WEIGHTS[month_idx]
        # Add each day weighted by its month
        if random.random() < weight / max(MONTH_WEIGHTS):
            all_candidate_dates.append(current)
        current += timedelta(days=1)

    # If we don't have enough candidates, just use uniform dates
    if len(all_candidate_dates) < n:
        all_candidate_dates = [
            start_date + timedelta(days=random.randint(0, (end_date - start_date).days))
            for _ in range(n * 2)
        ]

    records = []

    for _ in range(n):
        # Pick agent weighted by agency size
        agent_row = random.choices(agent_rows, weights=agent_weights, k=1)[0]
        agent_id = agent_row["agent_id"]
        agency_id = agent_row["agency_id"]

        # Pick property
        prop = property_rows[random.randint(0, n_properties - 1)]

        # Use property location for suburb/postcode/lga
        suburb = prop["suburb"]
        postcode = prop["postcode"]
        lga = prop["lga"]

        appraisal_type = random.choices(APPRAISAL_TYPES, weights=APPRAISAL_TYPE_WEIGHTS, k=1)[0]

        request_date = random.choice(all_candidate_dates)

        records.append(
            {
                "appraisal_id": str(uuid.uuid4()),
                "agent_id": agent_id,
                "agency_id": agency_id,
                "property_id": prop["property_id"],
                "appraisal_type": appraisal_type,
                "request_date": request_date,
                "suburb": suburb,
                "postcode": postcode,
                "lga": lga,
                "_ingested_at": pd.Timestamp.now(),
            }
        )

    return pd.DataFrame(records)
