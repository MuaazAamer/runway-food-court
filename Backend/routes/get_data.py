from fastapi import APIRouter, HTTPException

from db import connect

router = APIRouter()

@router.get("/items/")
async def get_items():
    connection = connect()
    try:
        rows = connection.execute("SELECT * FROM items").fetchall()
        if not rows:
            raise HTTPException(status_code=404, detail="nothing found")
        return [dict(row) for row in rows]
    finally:
        connection.close()
