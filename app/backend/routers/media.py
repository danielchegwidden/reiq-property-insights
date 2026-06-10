import io
import csv
import re
from fastapi import APIRouter, Query, Depends
from fastapi.responses import StreamingResponse
from typing import Optional
from backend.sql_service import get_sql_service, SQLService

router = APIRouter()

_DATE_RE = re.compile(r"^\d{4}-\d{2}(-\d{2})?$")
_SAFE_RE = re.compile(r"^[A-Za-z0-9 _\-/]+$")

_MEDIA_COLUMNS = [
    "lga", "property_type", "settlement_quarter",
    "transaction_count", "median_price_delta_pct",
    "median_days_on_market", "median_sale_price", "finance_share_pct",
]


def _safe_str(value: Optional[str], pattern: re.Pattern = _SAFE_RE) -> Optional[str]:
    if value is None:
        return None
    return value if pattern.match(value) else None


@router.get("/summary")
def get_media_summary(
    quarter: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    """Returns aggregated market stats from gold_media_summary — no agent/agency PII."""
    clauses = ["1=1"]
    if q := _safe_str(quarter):
        clauses.append(f"settlement_quarter = '{q}'")
    if lg := _safe_str(lga):
        clauses.append(f"lga = '{lg}'")
    if pt := _safe_str(property_type):
        clauses.append(f"property_type = '{pt}'")
    where = " AND ".join(clauses)

    rows = svc.query(f"""
        SELECT
            lga,
            property_type,
            settlement_quarter,
            SUM(transaction_count) AS transaction_count,
            ROUND(AVG(median_price_delta_pct), 2) AS median_price_delta_pct,
            ROUND(AVG(median_days_on_market), 1) AS median_days_on_market,
            ROUND(AVG(median_sale_price), 0) AS median_sale_price,
            ROUND(AVG(finance_share_pct), 1) AS finance_share_pct
        FROM {svc.gold("gold_media_summary")}
        WHERE {where}
        GROUP BY lga, property_type, settlement_quarter
        ORDER BY settlement_quarter DESC, lga
    """)

    # Also return a headline summary across all rows
    headline_rows = svc.query(f"""
        SELECT
            ROUND(AVG(median_price_delta_pct), 2) AS headline_price_delta_pct,
            ROUND(AVG(median_days_on_market), 1) AS headline_days_on_market,
            ROUND(AVG(median_sale_price), 0) AS headline_sale_price,
            ROUND(AVG(finance_share_pct), 1) AS headline_finance_share_pct,
            SUM(transaction_count) AS total_transactions
        FROM {svc.gold("gold_media_summary")}
        WHERE {where}
    """)

    h = headline_rows[0] if headline_rows else {}
    return {
        "summary": rows,
        # Flat headline fields for the KPI tiles in the frontend
        "median_price_delta_pct": h.get("headline_price_delta_pct"),
        "median_days_on_market": h.get("headline_days_on_market"),
        "median_sale_price": h.get("headline_sale_price"),
        "finance_share_pct": h.get("headline_finance_share_pct"),
        "total_transactions": h.get("total_transactions"),
    }


@router.get("/export.csv")
def export_media_csv(
    quarter: Optional[str] = Query(None),
    lga: Optional[str] = Query(None),
    property_type: Optional[str] = Query(None),
    svc: SQLService = Depends(get_sql_service),
):
    """Stream media summary as CSV download — no PII."""
    clauses = ["1=1"]
    if q := _safe_str(quarter):
        clauses.append(f"settlement_quarter = '{q}'")
    if lg := _safe_str(lga):
        clauses.append(f"lga = '{lg}'")
    if pt := _safe_str(property_type):
        clauses.append(f"property_type = '{pt}'")
    where = " AND ".join(clauses)

    rows = svc.query(f"""
        SELECT lga, property_type, settlement_quarter,
               SUM(transaction_count) AS transaction_count,
               ROUND(AVG(median_price_delta_pct), 2) AS median_price_delta_pct,
               ROUND(AVG(median_days_on_market), 1) AS median_days_on_market,
               ROUND(AVG(median_sale_price), 0) AS median_sale_price,
               ROUND(AVG(finance_share_pct), 1) AS finance_share_pct
        FROM {svc.gold("gold_media_summary")}
        WHERE {where}
        GROUP BY lga, property_type, settlement_quarter
        ORDER BY settlement_quarter DESC, lga
    """)

    def generate():
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=_MEDIA_COLUMNS, extrasaction="ignore")
        writer.writeheader()
        yield output.getvalue()
        for row in rows:
            output = io.StringIO()
            writer = csv.DictWriter(output, fieldnames=_MEDIA_COLUMNS, extrasaction="ignore")
            writer.writerow(row)
            yield output.getvalue()

    return StreamingResponse(
        generate(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=reiq_market_summary.csv"},
    )
