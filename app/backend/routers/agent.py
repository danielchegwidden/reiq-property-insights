import re
from fastapi import APIRouter, Header, Depends
from typing import Optional
from backend.sql_service import get_sql_service, SQLService

router = APIRouter()

_SAFE_RE = re.compile(r"^[A-Za-z0-9 _\-/]+$")


def _safe_str(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    return value if _SAFE_RE.match(value) else None


def get_demo_agent_id(x_demo_agent_id: Optional[str] = Header(None)) -> Optional[str]:
    return _safe_str(x_demo_agent_id)


@router.get("/me/metrics")
def get_agent_metrics(
    agent_id: Optional[str] = Depends(get_demo_agent_id),
    svc: SQLService = Depends(get_sql_service),
):
    if not agent_id:
        return {"monthly": []}
    rows = svc.query(f"""
        SELECT year_month, property_type, transaction_type,
               transaction_count, median_price_delta_pct,
               median_days_on_market, finance_share_pct,
               peer_percentile_tom, peer_percentile_price_delta
        FROM {svc.gold("gold_agent_metrics")}
        WHERE agent_id = '{agent_id}'
        ORDER BY year_month DESC
        LIMIT 24
    """)
    return {"monthly": rows}


@router.get("/me/benchmark")
def get_agent_benchmark(
    agent_id: Optional[str] = Depends(get_demo_agent_id),
    svc: SQLService = Depends(get_sql_service),
):
    if not agent_id:
        return {"agent": {}, "peers": {}}

    agent_rows = svc.query(f"""
        SELECT lga, property_type,
               ROUND(AVG(median_price_delta_pct), 2) AS avg_price_delta_pct,
               ROUND(AVG(median_days_on_market), 1) AS avg_dom,
               SUM(transaction_count) AS total_transactions,
               ROUND(AVG(peer_percentile_tom) * 100, 0) AS tom_percentile,
               ROUND(AVG(peer_percentile_price_delta) * 100, 0) AS delta_percentile
        FROM {svc.gold("gold_agent_metrics")}
        WHERE agent_id = '{agent_id}'
        AND year_month >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 365), 'yyyy-MM')
        GROUP BY lga, property_type
    """)

    if not agent_rows:
        return {"agent": {}, "peers": {}}

    lga = _safe_str(agent_rows[0].get("lga", "")) or ""
    prop_type = _safe_str(agent_rows[0].get("property_type", "")) or ""

    peer_rows = svc.query(f"""
        SELECT
            ROUND(AVG(median_price_delta_pct), 2) AS peer_median_price_delta,
            ROUND(percentile_approx(median_price_delta_pct, 0.25), 2) AS peer_p25_price_delta,
            ROUND(percentile_approx(median_price_delta_pct, 0.75), 2) AS peer_p75_price_delta,
            ROUND(AVG(median_days_on_market), 1) AS peer_median_dom,
            ROUND(percentile_approx(median_days_on_market, 0.25), 1) AS peer_p25_dom,
            ROUND(percentile_approx(median_days_on_market, 0.75), 1) AS peer_p75_dom,
            COUNT(DISTINCT agent_id) AS peer_count
        FROM {svc.gold("gold_agent_metrics")}
        WHERE lga = '{lga}'
        AND property_type = '{prop_type}'
        AND year_month >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), 365), 'yyyy-MM')
    """)
    return {"agent": agent_rows[0] if agent_rows else {}, "peers": peer_rows[0] if peer_rows else {}}


@router.get("/list")
def list_agents(
    agency_id: Optional[str] = None,
    svc: SQLService = Depends(get_sql_service),
):
    """List agents for demo persona selector population."""
    safe_agency_id = _safe_str(agency_id)
    where = f"WHERE agency_id = '{safe_agency_id}'" if safe_agency_id else ""
    rows = svc.query(f"""
        SELECT agent_id, agent_name, agency_id, membership_status
        FROM {svc.silver("silver_agents")}
        {where}
        LIMIT 100
    """)
    return {"agents": rows}
