from datetime import datetime

from fastapi import APIRouter, HTTPException, Query

from services.working_day import service_window

router = APIRouter()

def read_day(value: str):
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="invalid period")

@router.get("/service_window/")
async def get_service_window(
    period: str | None = None,
    start_date: str | None = Query(None, alias="from"),
    end_date: str | None = Query(None, alias="to"),
):
    if period:
        try:
            return service_window(kind=period)
        except ValueError:
            raise HTTPException(status_code=400, detail="invalid period")
    if not start_date or not end_date:
        raise HTTPException(status_code=400, detail="invalid period")
    return service_window(start_day=read_day(start_date), end_day=read_day(end_date))
