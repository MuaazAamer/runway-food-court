from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from services.active_order import InvalidOrder
from services.receipt import generate_receipt

router = APIRouter()

@router.get("/print_order/{order_id}")
async def print_order(order_id: int, kind: str = "view"):
    try:
        pdf = generate_receipt(order_id, kind)
    except InvalidOrder:
        raise HTTPException(status_code=400, detail="invalid order")
    return Response(content=pdf, media_type="application/pdf")
