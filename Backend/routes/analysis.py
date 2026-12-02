from datetime import datetime

from fastapi import APIRouter, HTTPException

from db import connect
from services.working_day import business_day, service_window

router = APIRouter()

def period_bounds(period: str):
    try:
        window = service_window(kind=period)
    except ValueError:
        raise HTTPException(status_code=400, detail="invalid period")
    return window["start"], window["end"]

def split_total(rows, parcel: int):
    chosen = [row for row in rows if row["is_parcel"] == parcel]
    return {
        "order_count": len(chosen),
        "total": sum(row["total"] for row in chosen),
    }

def best_day(rows):
    if not rows:
        return None
    days = {}
    for row in rows:
        day = business_day(datetime.fromisoformat(row["completed_at"])).isoformat()
        current = days.setdefault(day, {"date": day, "total": 0, "order_count": 0})
        current["total"] += row["total"]
        current["order_count"] += 1
    return max(days.values(), key=lambda day: (day["total"], day["date"]))

@router.get("/analysis/")
async def analysis(period: str = "day"):
    start, end = period_bounds(period)
    connection = connect()
    try:
        orders = connection.execute(
            """
            SELECT id, total, is_parcel, completed_at
            FROM completed_orders
            WHERE completed_at >= ? AND completed_at <= ?
            """,
            (start, end),
        ).fetchall()
        items = connection.execute(
            """
            SELECT c.item_id,
                   MAX(COALESCE(i.name, c.item_name)) AS name,
                   SUM(CASE WHEN c.qty > 0 THEN c.qty ELSE c.count END) AS quantity,
                   SUM(c.line_total) AS total
            FROM completed_order_items c
            JOIN completed_orders o ON o.id = c.order_id
            LEFT JOIN items i ON i.id = c.item_id
            WHERE o.completed_at >= ? AND o.completed_at <= ?
            GROUP BY c.item_id
            ORDER BY total DESC, name
            """,
            (start, end),
        ).fetchall()
    finally:
        connection.close()

    return {
        "sales": {
            "total": sum(row["total"] for row in orders),
            "order_count": len(orders),
        },
        "best_day": best_day(orders),
        "parcel": split_total(orders, 1),
        "table": split_total(orders, 0),
        "items": [dict(row) for row in items],
    }
