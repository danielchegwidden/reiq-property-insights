import re
from fastapi import APIRouter, Query, Depends
from typing import Optional
from backend.sql_service import get_sql_service, SQLService

router = APIRouter()

_DATE_RE = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")
_SAFE_RE = re.compile(r"^[A-Za-z0-9 _\-/]+$")


def _safe_str(value: Optional[str], pattern: re.Pattern = _SAFE_RE) -> Optional[str]:
    """Return value only if it matches the allowed pattern, else None."""
    if value is None:
        return None
    return value if pattern.match(value) else None


@router.get("/price-delta")
def get_price_delta(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    suburb: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    where_clauses = ["1=1"]
    if df := _safe_str(date_from, _DATE_RE):
        where_clauses.append(f"year_month >= '{df[:7]}'")
    if dt := _safe_str(date_to, _DATE_RE):
        where_clauses.append(f"year_month <= '{dt[:7]}'")
    if pt := _safe_str(property_type):
        where_clauses.append(f"property_type = '{pt}'")
    if lg := _safe_str(lga):
        where_clauses.append(f"lga = '{lg}'")
    if sb := _safe_str(suburb):
        where_clauses.append(f"suburb = '{sb}'")
    where = " AND ".join(where_clauses)

    rows = svc.query(f"""
        SELECT year_month, property_type,
               ROUND(AVG(median_price_delta_pct), 2) AS median_price_delta_pct,
               ROUND(AVG(p25_price_delta_pct), 2) AS p25,
               ROUND(AVG(p75_price_delta_pct), 2) AS p75,
               SUM(transaction_count) AS transaction_count,
               ROUND(AVG(median_list_price), 0) AS median_list_price,
               ROUND(AVG(median_sale_price), 0) AS median_sale_price
        FROM {svc.gold("gold_market_monthly")}
        WHERE {where}
        GROUP BY year_month, property_type
        ORDER BY year_month
    """)
    return {"monthly": rows}


@router.get("/time-on-market")
def get_time_on_market(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    where_clauses = ["1=1"]
    if df := _safe_str(date_from, _DATE_RE):
        where_clauses.append(f"year_month >= '{df[:7]}'")
    if dt := _safe_str(date_to, _DATE_RE):
        where_clauses.append(f"year_month <= '{dt[:7]}'")
    if pt := _safe_str(property_type):
        where_clauses.append(f"property_type = '{pt}'")
    if lg := _safe_str(lga):
        where_clauses.append(f"lga = '{lg}'")
    where = " AND ".join(where_clauses)

    rows = svc.query(f"""
        SELECT year_month,
               ROUND(AVG(median_days_on_market), 1) AS median_dom,
               ROUND(AVG(p25_dom), 1) AS p25_dom,
               ROUND(AVG(p75_dom), 1) AS p75_dom,
               SUM(transaction_count) AS transaction_count
        FROM {svc.gold("gold_market_monthly")}
        WHERE {where}
        GROUP BY year_month
        ORDER BY year_month
    """)
    return {"monthly": rows}


@router.get("/summary")
def get_market_summary(svc: SQLService = Depends(get_sql_service)):
    """Current period headline KPIs for the Dashboard."""
    rows = svc.query(f"""
        SELECT
            ROUND(AVG(median_price_delta_pct), 2) AS median_price_delta_pct,
            ROUND(AVG(median_days_on_market), 1) AS median_days_on_market,
            ROUND(AVG(finance_share_pct), 1) AS finance_share_pct,
            SUM(transaction_count) AS total_transactions
        FROM {svc.gold("gold_market_monthly")}
        WHERE year_month = DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 30), 'yyyy-MM')
    """)
    prev_rows = svc.query(f"""
        SELECT
            ROUND(AVG(median_price_delta_pct), 2) AS prev_price_delta_pct,
            ROUND(AVG(median_days_on_market), 1) AS prev_days_on_market
        FROM {svc.gold("gold_market_monthly")}
        WHERE year_month = DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 60), 'yyyy-MM')
    """)
    return {"current": rows[0] if rows else {}, "previous": prev_rows[0] if prev_rows else {}}
