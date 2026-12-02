from fastapi import APIRouter, HTTPException

from models.active_order import ActiveOrderItem, OrderSeating, RemoveOrderItem
from services.active_order import (
    InvalidOrder,
    add_item,
    complete_order,
    completed_orders,
    current_order,
    delete_order,
    place_order,
    placed_orders,
    remove_item,
    reopen_order,
    set_seating,
)
from services.working_day import service_window

router = APIRouter()

def run(action):
    try:
        return action()
    except InvalidOrder:
        raise HTTPException(status_code=400, detail="invalid order")

@router.get("/active_order/")
async def get_active_order():
    order = current_order()
    if order is None:
        raise HTTPException(status_code=404, detail="nothing found")
    return order

@router.get("/placed_orders/")
async def get_placed_orders():
    return placed_orders()

@router.get("/completed_orders/")
async def get_completed_orders(period: str | None = None):
    if period is None:
        return completed_orders()
    try:
        window = service_window(kind=period)
    except ValueError:
        raise HTTPException(status_code=400, detail="invalid period")
    return completed_orders(window["start"], window["end"])

@router.post("/reopen_active_order/{order_id}")
async def reopen_active_order(order_id: int):
    return run(lambda: reopen_order(order_id))

@router.post("/complete_active_order/{order_id}")
async def complete_active_order(order_id: int):
    run(lambda: complete_order(order_id))
    return {"message": "completed"}

@router.post("/delete_active_order/{order_id}")
async def delete_active_order(order_id: int):
    run(lambda: delete_order(order_id))
    return {"message": "deleted"}

@router.post("/add_active_order/")
async def add_active_order(body: ActiveOrderItem):
    return run(lambda: add_item(body))

@router.post("/remove_active_order_item/")
async def remove_active_order_item(body: RemoveOrderItem):
    return run(lambda: remove_item(body.item_id, body.label))

@router.post("/active_order_seating/")
async def active_order_seating(body: OrderSeating):
    return run(lambda: set_seating(body.table_no, body.is_parcel))

@router.post("/place_active_order/")
async def place_active_order(body: OrderSeating):
    run(lambda: place_order(body.table_no, body.is_parcel))
    return {"message": "placed"}
