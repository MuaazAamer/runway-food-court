from datetime import datetime
from io import BytesIO

from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from services.active_order import InvalidOrder, database, named_lines, order_card, read_lines

PAGE_WIDTH = 85 * mm
LEFT = 4 * mm
RIGHT = PAGE_WIDTH - 4 * mm

def center_text(c, text, y, font="Helvetica", size=9):
    c.setFont(font, size)
    text_width = c.stringWidth(text, font, size)
    c.drawString((PAGE_WIDTH - text_width) / 2, y, text)

def placed_stamp(value):
    try:
        moment = datetime.fromisoformat(value)
    except (TypeError, ValueError):
        return str(value or "")
    return moment.strftime("%d-%b-%Y %I:%M:%S %p")

def seat_line(order):
    if order["is_parcel"] == 1:
        return "Parcel"
    if order["table_no"] is None:
        return "Table"
    return f"Table {order['table_no']}"

def view_order(order_id):
    with database() as connection:
        row = connection.execute(
            """
            SELECT id, order_no, items, table_no, is_parcel, placed_at
            FROM active_orders
            WHERE id = ? AND status = 'placed'
            """,
            (order_id,),
        ).fetchone()
        if row is None:
            raise InvalidOrder()
        return order_card(row, named_lines(connection, read_lines(row["items"])))

def view_receipt(order):
    items = order["items"]
    row_height = 5 * mm
    height = 36 * mm + max(len(items), 1) * row_height
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=(PAGE_WIDTH, height))
    y = height - 8 * mm

    center_text(c, f"Order {order['order_no']}", y, "Helvetica-Bold", 12)
    y -= 6 * mm
    center_text(c, placed_stamp(order["placed_at"]), y, "Helvetica", 8)
    y -= 5 * mm
    center_text(c, seat_line(order), y, "Helvetica-Bold", 9)
    y -= 4 * mm
    c.line(LEFT, y, RIGHT, y)
    y -= 5 * mm

    c.setFont("Helvetica-Bold", 8)
    c.drawString(LEFT, y, "Label")
    c.drawString(22 * mm, y, "Item")
    c.drawRightString(RIGHT, y, "Qty")
    y -= 2 * mm
    c.line(LEFT, y, RIGHT, y)
    y -= 5 * mm

    c.setFont("Helvetica", 8)
    for item in items:
        c.drawString(LEFT, y, str(item["label"] or "")[:10])
        c.drawString(22 * mm, y, str(item["name"] or "")[:26])
        c.drawRightString(RIGHT, y, str(item["quantity"]))
        y -= row_height

    c.save()
    return buffer.getvalue()

def complete_receipt(order_id):
    raise InvalidOrder()

def generate_receipt(order_id, kind):
    if kind == "complete":
        return complete_receipt(order_id)
    if kind != "view":
        raise InvalidOrder()
    return view_receipt(view_order(order_id))
