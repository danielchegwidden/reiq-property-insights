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


@router.get("/share")
def get_finance_share(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    """Returns financed vs cash transaction breakdown and monthly trend."""
    where_clauses = ["1=1"]
    if df := _safe_str(date_from, _DATE_RE):
        where_clauses.append(f"year_month >= '{df[:7]}'")
    if dt := _safe_str(date_to, _DATE_RE):
        where_clauses.append(f"year_month <= '{dt[:7]}'")
    if lg := _safe_str(lga):
        where_clauses.append(f"lga = '{lg}'")
    if pt := _safe_str(property_type):
        where_clauses.append(f"property_type = '{pt}'")
    where = " AND ".join(where_clauses)

    # Overall summary
    summary_rows = svc.query(f"""
        SELECT
            ROUND(AVG(finance_share_pct), 1) AS financed_pct,
            ROUND(100 - AVG(finance_share_pct), 1) AS cash_pct
        FROM {svc.gold("gold_market_monthly")}
        WHERE {where}
    """)

    # Monthly trend
    monthly_rows = svc.query(f"""
        SELECT
            year_month,
            ROUND(AVG(finance_share_pct), 1) AS finance_share_pct,
            SUM(transaction_count) AS transaction_count
        FROM {svc.gold("gold_market_monthly")}
        WHERE {where}
        GROUP BY year_month
        ORDER BY year_month
    """)

    summary = summary_rows[0] if summary_rows else {"financed_pct": None, "cash_pct": None}
    return {
        "financed_pct": summary.get("financed_pct"),
        "cash_pct": summary.get("cash_pct"),
        "monthly": monthly_rows,
    }
