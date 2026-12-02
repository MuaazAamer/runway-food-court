from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from db import connect
from services.working_day import working_day

router = APIRouter()

class StockAdd(BaseModel):
    item_id: int
    quantity: int

@router.get("/stock/")
async def stock():
    connection = connect()
    try:
        rows = connection.execute(
            """
            SELECT i.id AS item_id,
                   COALESCE(added.quantity, 0) - COALESCE(used.quantity, 0) AS quantity,
                   COALESCE(used.quantity, 0) AS used
            FROM items i
            LEFT JOIN (
                SELECT item_id, SUM(quantity) AS quantity
                FROM stock_movements
                WHERE type = 'RESTOCK'
                GROUP BY item_id
            ) added ON added.item_id = i.id
            LEFT JOIN (
                SELECT item_id, SUM(CASE WHEN qty > 0 THEN qty ELSE count END) AS quantity
                FROM completed_order_items
                GROUP BY item_id
            ) used ON used.item_id = i.id
            WHERE i.track_stock = 1 AND i.is_active = 1
            """
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        connection.close()

@router.post("/add_stock/")
async def add_stock(body: StockAdd):
    if body.item_id < 1 or body.quantity < 1:
        raise HTTPException(status_code=400, detail="invalid stock")

    moment = datetime.now()
    now = moment.isoformat(timespec="seconds")
    connection = connect()
    try:
        item = connection.execute(
            "SELECT id FROM items WHERE id = ? AND track_stock = 1 AND is_active = 1",
            (body.item_id,),
        ).fetchone()
        if item is None:
            raise HTTPException(status_code=400, detail="invalid stock")
        connection.execute(
            """
            INSERT INTO stock_movements (item_id, quantity, type, movement_date, created_at)
            VALUES (?, ?, 'RESTOCK', ?, ?)
            """,
            (body.item_id, body.quantity, working_day(moment), now),
        )
        connection.commit()
    finally:
        connection.close()

    return {"message": "added stock"}
