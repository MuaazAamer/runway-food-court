from pydantic import BaseModel

class ActiveOrderItem(BaseModel):
    item_id: int
    label: str | None = None
    qty: int = 0
    count: int = 0

class RemoveOrderItem(BaseModel):
    item_id: int
    label: str | None = None

class OrderSeating(BaseModel):
    table_no: int | None = None
    is_parcel: int = 0
