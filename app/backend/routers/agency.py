import re
from fastapi import APIRouter, Header, Depends
from typing import Optional
from backend.sql_service import get_sql_service, SQLService

router = APIRouter()

_SAFE_RE = re.compile(r"^[A-Za-z0-9 _\-/]+$")
_DATE_RE = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")


def _safe_str(value: Optional[str], pattern: re.Pattern = _SAFE_RE) -> Optional[str]:
    if value is None:
        return None
    return value if pattern.match(value) else None


def get_demo_agency_id(x_demo_agency_id: Optional[str] = Header(None)) -> Optional[str]:
    return _safe_str(x_demo_agency_id)


@router.get("/{agency_id}/metrics")
def get_agency_metrics(
    agency_id: str,
    svc: SQLService = Depends(get_sql_service),
):
    safe_id = _safe_str(agency_id)
    if not safe_id:
        return {"monthly": []}
    rows = svc.query(f"""
        SELECT year_month, property_type, transaction_type,
               transaction_count, median_price_delta_pct,
               median_days_on_market, finance_share_pct,
               active_agent_count
        FROM {svc.gold("gold_agency_metrics")}
        WHERE agency_id = '{safe_id}'
        ORDER BY year_month DESC
        LIMIT 24
    """)
    return {"monthly": rows}


@router.get("/{agency_id}/benchmark")
def get_agency_benchmark(
    agency_id: str,
    svc: SQLService = Depends(get_sql_service),
):
    safe_id = _safe_str(agency_id)
    if not safe_id:
        return {"agent": {}, "peers": {}}

    agency_rows = svc.query(f"""
        SELECT lga, property_type,
               ROUND(AVG(median_price_delta_pct), 2) AS avg_price_delta_pct,
               ROUND(AVG(median_days_on_market), 1) AS avg_dom,
               SUM(transaction_count) AS total_transactions,
               ROUND(AVG(peer_percentile_tom) * 100, 0) AS tom_percentile,
               ROUND(AVG(peer_percentile_price_delta) * 100, 0) AS delta_percentile,
               MAX(active_agent_count) AS active_agent_count
        FROM {svc.gold("gold_agency_metrics")}
        WHERE agency_id = '{safe_id}'
        AND year_month >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 365), 'yyyy-MM')
        GROUP BY lga, property_type
    """)

    if not agency_rows:
        return {"agent": {}, "peers": {}}

    lga = _safe_str(agency_rows[0].get("lga", "")) or ""
    prop_type = _safe_str(agency_rows[0].get("property_type", "")) or ""

    peer_rows = svc.query(f"""
        SELECT
            ROUND(AVG(median_price_delta_pct), 2) AS peer_median_price_delta,
            ROUND(percentile_approx(median_price_delta_pct, 0.25), 2) AS peer_p25_price_delta,
            ROUND(percentile_approx(median_price_delta_pct, 0.75), 2) AS peer_p75_price_delta,
            ROUND(AVG(median_days_on_market), 1) AS peer_median_dom,
            ROUND(percentile_approx(median_days_on_market, 0.25), 1) AS peer_p25_dom,
            ROUND(percentile_approx(median_days_on_market, 0.75), 1) AS peer_p75_dom,
            COUNT(DISTINCT agency_id) AS peer_count
        FROM {svc.gold("gold_agency_metrics")}
        WHERE lga = '{lga}'
        AND property_type = '{prop_type}'
        AND year_month >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 365), 'yyyy-MM')
    """)
    return {"agent": agency_rows[0] if agency_rows else {}, "peers": peer_rows[0] if peer_rows else {}}


@router.get("/list")
def list_agencies(
    svc: SQLService = Depends(get_sql_service),
):
    """List agencies for demo persona selector population."""
    rows = svc.query(f"""
        SELECT agency_id, agency_name, membership_status, active_agent_count
        FROM {svc.silver("silver_agencies")}
        ORDER BY agency_name
        LIMIT 100
    """)
    return {"agencies": rows}
