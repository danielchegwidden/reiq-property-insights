import re
from fastapi import APIRouter, Query, Depends
from typing import Optional
from backend.sql_service import get_sql_service, SQLService

router = APIRouter()

_DATE_RE = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")
_SAFE_RE = re.compile(r"^[A-Za-z0-9 _\-/]+$")


def _safe_str(value: Optional[str], pattern: re.Pattern = _SAFE_RE) -> Optional[str]:
    if value is None:
        return None
    return value if pattern.match(value) else None


@router.get("/origins")
def get_buyer_origins(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    """Returns buyer origin breakdown by SA2 area."""
    where_clauses = ["1=1"]
    if df := _safe_str(date_from, _DATE_RE):
        where_clauses.append(f"year_month >= '{df[:7]}'")
    if dt := _safe_str(date_to, _DATE_RE):
        where_clauses.append(f"year_month <= '{dt[:7]}'")
    if lg := _safe_str(lga):
        where_clauses.append(f"lga = '{lg}'")
    where = " AND ".join(where_clauses)

    rows = svc.query(f"""
        SELECT
            purchaser_state AS state,
            purchaser_postcode,
            SUM(buyer_count) AS buyer_count,
            ROUND(AVG(median_purchase_price), 0) AS median_price,
            ROUND(AVG(finance_share_pct), 1) AS finance_share_pct
        FROM {svc.gold("gold_buyer_origins")}
        WHERE {where}
        GROUP BY purchaser_state, purchaser_postcode
        ORDER BY buyer_count DESC
    """)
    return {"origins": rows}


@router.get("/summary")
def get_buyer_summary(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    """Returns high-level buyer state origin percentages."""
    where_clauses = ["1=1"]
    if df := _safe_str(date_from, _DATE_RE):
        where_clauses.append(f"year_month >= '{df[:7]}'")
    if dt := _safe_str(date_to, _DATE_RE):
        where_clauses.append(f"year_month <= '{dt[:7]}'")
    if lg := _safe_str(lga):
        where_clauses.append(f"lga = '{lg}'")
    where = " AND ".join(where_clauses)

    rows = svc.query(f"""
        SELECT
            ROUND(
                SUM(CASE WHEN purchaser_state = 'QLD' THEN buyer_count ELSE 0 END) * 100.0
                / NULLIF(SUM(buyer_count), 0), 1
            ) AS qld_pct,
            ROUND(
                SUM(CASE WHEN purchaser_state = 'NSW' THEN buyer_count ELSE 0 END) * 100.0
                / NULLIF(SUM(buyer_count), 0), 1
            ) AS nsw_pct,
            ROUND(
                SUM(CASE WHEN purchaser_state = 'VIC' THEN buyer_count ELSE 0 END) * 100.0
                / NULLIF(SUM(buyer_count), 0), 1
            ) AS vic_pct,
            ROUND(
                SUM(CASE WHEN purchaser_state NOT IN ('QLD', 'NSW', 'VIC', 'OVERSEAS') THEN buyer_count ELSE 0 END) * 100.0
                / NULLIF(SUM(buyer_count), 0), 1
            ) AS other_state_pct,
            ROUND(
                SUM(CASE WHEN purchaser_state = 'OVERSEAS' THEN buyer_count ELSE 0 END) * 100.0
                / NULLIF(SUM(buyer_count), 0), 1
            ) AS overseas_pct
        FROM {svc.gold("gold_buyer_origins")}
        WHERE {where}
    """)
    return rows[0] if rows else {
        "qld_pct": None,
        "nsw_pct": None,
        "vic_pct": None,
        "other_state_pct": None,
        "overseas_pct": None,
    }
