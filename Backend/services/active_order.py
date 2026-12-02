import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime

from db import connect
from models.active_order import ActiveOrderItem
from services.working_day import working_day

class InvalidOrder(Exception):
    pass

@contextmanager
def database():
    connection = connect()
    try:
        yield connection
    except sqlite3.IntegrityError:
        raise InvalidOrder()
    finally:
        connection.close()

def timestamp():
    return datetime.now().isoformat(timespec="seconds")

def clean_label(label):
    if not label:
        return None
    return label.strip()

def shown_quantity(qty, count):
    return qty if qty > 0 else count

def line_view(item_id, name, label, qty, count, unit_price=None, line_total=None):
    line = {
        "item_id": item_id,
        "name": name,
        "label": label,
        "quantity": shown_quantity(qty, count),
    }
    if unit_price is not None:
        line["price"] = unit_price
        line["line_total"] = line_total
    return line

def read_lines(raw):
    try:
        lines = json.loads(raw or "[]")
    except json.JSONDecodeError:
        return []
    if not isinstance(lines, list):
        return []
    return lines

def item_count(lines):
    total = 0
    for line in lines:
        if isinstance(line, dict):
            total += int(line.get("qty") or 0) + int(line.get("count") or 0)
    return total

def named_lines(connection, lines):
    named = []
    for line in lines:
        if not isinstance(line, dict):
            continue
        item_id = line.get("item_id")
        row = connection.execute("SELECT name FROM items WHERE id = ?", (item_id,)).fetchone()
        qty = int(line.get("qty") or 0)
        count = int(line.get("count") or 0)
        named.append(line_view(item_id, row["name"] if row else "", line.get("label"), qty, count))
    return named

def order_summary(connection, order_id, order_no, status, lines, table_no, is_parcel):
    return {
        "id": order_id,
        "order_no": order_no,
        "table_no": table_no,
        "is_parcel": is_parcel,
        "item_count": item_count(lines),
        "status": status,
        "items": named_lines(connection, lines),
    }

def order_card(row, items):
    card = {
        "id": row["id"],
        "order_no": row["order_no"],
        "table_no": row["table_no"],
        "is_parcel": row["is_parcel"],
        "placed_at": row["placed_at"],
        "items": items,
    }
    if "total" in row.keys():
        card["total"] = row["total"]
    return card

def latest_draft(connection):
    return connection.execute(
        """
        SELECT id, order_date, order_no, items, status, table_no, is_parcel
        FROM active_orders
        WHERE status = 'in_progress'
        ORDER BY updated_at DESC, id DESC
        LIMIT 1
        """
    ).fetchone()

def next_order_no(connection, order_date):
    row = connection.execute(
        """
        SELECT COALESCE(MAX(n), 0) + 1 FROM (
            SELECT order_no AS n FROM active_orders WHERE order_date = ?
            UNION ALL
            SELECT order_no AS n FROM completed_orders WHERE order_date = ?
        )
        """,
        (order_date, order_date),
    ).fetchone()
    return row[0]

def seating(table_no, is_parcel, require_table):
    if is_parcel not in (0, 1):
        raise InvalidOrder()
    if is_parcel == 1:
        return None, 1
    if table_no is not None and not 1 <= table_no <= 12:
        raise InvalidOrder()
    if require_table and (table_no is None or not 1 <= table_no <= 12):
        raise InvalidOrder()
    return table_no, 0

def current_order():
    with database() as connection:
        row = latest_draft(connection)
        if row is None:
            return None
        lines = read_lines(row["items"])
        if item_count(lines) < 1:
            return None
        return order_summary(connection, row["id"], row["order_no"], row["status"], lines, row["table_no"], row["is_parcel"])

def placed_orders():
    with database() as connection:
        rows = connection.execute(
            """
            SELECT id, order_no, items, table_no, is_parcel, placed_at
            FROM active_orders
            WHERE status = 'placed'
            ORDER BY placed_at DESC
            """
        ).fetchall()
        return [
            order_card(row, named_lines(connection, read_lines(row["items"])))
            for row in rows
        ]

def reopen_order(order_id):
    now = timestamp()
    with database() as connection:
        order = connection.execute(
            """
            SELECT id, order_no, items, table_no, is_parcel
            FROM active_orders
            WHERE id = ? AND status = 'placed'
            """,
            (order_id,),
        ).fetchone()
        if order is None or order["order_no"] is None:
            raise InvalidOrder()
        connection.execute(
            "UPDATE active_orders SET status = 'in_progress', placed_at = NULL, updated_at = ? WHERE id = ?",
            (now, order["id"]),
        )
        connection.commit()
        return order_summary(
            connection,
            order["id"],
            order["order_no"],
            "in_progress",
            read_lines(order["items"]),
            order["table_no"],
            order["is_parcel"],
        )

def price_for(connection, item_id, label):
    if label:
        row = connection.execute(
            "SELECT price FROM item_price WHERE item_id = ? AND label = ? AND is_active = 1",
            (item_id, label),
        ).fetchone()
        if row is not None:
            return int(row["price"])
    row = connection.execute(
        "SELECT price FROM item_price WHERE item_id = ? AND label = 'Single' AND is_active = 1",
        (item_id,),
    ).fetchone()
    if row is None:
        raise InvalidOrder()
    return int(row["price"])

def priced_lines(connection, raw_lines):
    lines = []
    total = 0
    for raw in raw_lines:
        if not isinstance(raw, dict):
            continue
        item_id = raw.get("item_id")
        item = connection.execute("SELECT name FROM items WHERE id = ?", (item_id,)).fetchone()
        if item is None:
            raise InvalidOrder()
        label = raw.get("label") or None
        qty = int(raw.get("qty") or 0)
        count = int(raw.get("count") or 0)
        quantity = shown_quantity(qty, count)
        if quantity < 1:
            raise InvalidOrder()
        price = price_for(connection, item_id, label)
        line_total = price * quantity
        total += line_total
        lines.append((item_id, item["name"], label, qty, count, price, line_total))
    if not lines:
        raise InvalidOrder()
    return lines, total

def complete_order(order_id):
    now = timestamp()
    with database() as connection:
        order = connection.execute(
            """
            SELECT id, order_date, order_no, items, table_no, is_parcel, placed_at
            FROM active_orders
            WHERE id = ? AND status = 'placed'
            """,
            (order_id,),
        ).fetchone()
        if order is None or order["order_no"] is None or not order["placed_at"]:
            raise InvalidOrder()
        lines, total = priced_lines(connection, read_lines(order["items"]))
        cursor = connection.execute(
            """
            INSERT INTO completed_orders (
                order_date, order_no, table_no, is_parcel, total, placed_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order["order_date"],
                order["order_no"],
                order["table_no"],
                order["is_parcel"],
                total,
                order["placed_at"],
                now,
            ),
        )
        completed_id = cursor.lastrowid
        for line in lines:
            connection.execute(
                """
                INSERT INTO completed_order_items (
                    order_id, item_id, item_name, label, qty, count, unit_price, line_total
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (completed_id, *line),
            )
        connection.execute("DELETE FROM active_orders WHERE id = ?", (order["id"],))
        connection.commit()

def completed_orders(start=None, end=None):
    query = """
        SELECT id, order_no, table_no, is_parcel, placed_at, total
        FROM completed_orders
    """
    params = ()
    if start and end:
        query += " WHERE placed_at >= ? AND placed_at <= ?"
        params = (start, end)
    query += " ORDER BY completed_at DESC"
    with database() as connection:
        rows = connection.execute(query, params).fetchall()
        orders = []
        for row in rows:
            items = connection.execute(
                """
                SELECT item_id, item_name, label, qty, count, unit_price, line_total
                FROM completed_order_items
                WHERE order_id = ?
                ORDER BY id
                """,
                (row["id"],),
            ).fetchall()
            orders.append(order_card(row, [
                line_view(
                    item["item_id"],
                    item["item_name"],
                    item["label"],
                    item["qty"],
                    item["count"],
                    item["unit_price"],
                    item["line_total"],
                )
                for item in items
            ]))
        return orders

def delete_order(order_id):
    with database() as connection:
        cursor = connection.execute(
            "DELETE FROM active_orders WHERE id = ? AND status = 'placed'",
            (order_id,),
        )
        if cursor.rowcount != 1:
            raise InvalidOrder()
        connection.commit()

def add_item(body: ActiveOrderItem):
    label = clean_label(body.label)
    if body.item_id < 1 or body.qty < 0 or body.count < 0 or (body.qty == 0 and body.count == 0):
        raise InvalidOrder()

    now = timestamp()
    today = working_day()
    with database() as connection:
        item = connection.execute("SELECT id FROM items WHERE id = ?", (body.item_id,)).fetchone()
        if item is None:
            raise InvalidOrder()

        order = latest_draft(connection)
        line = {"item_id": body.item_id, "label": label, "qty": body.qty, "count": body.count}
        if order is None:
            lines = [line]
            order_no = next_order_no(connection, today)
            cursor = connection.execute(
                """
                INSERT INTO active_orders (
                    order_date, order_no, items, table_no, is_parcel, status, created_at, placed_at, updated_at
                ) VALUES (?, ?, ?, NULL, 0, 'in_progress', ?, NULL, ?)
                """,
                (today, order_no, json.dumps(lines), now, now),
            )
            order_id = cursor.lastrowid
            table_no = None
            is_parcel = 0
        else:
            lines = read_lines(order["items"])
            matched = False
            for existing in lines:
                if isinstance(existing, dict) and existing.get("item_id") == line["item_id"] and existing.get("label") == line["label"]:
                    existing["qty"] = int(existing.get("qty") or 0) + body.qty
                    existing["count"] = int(existing.get("count") or 0) + body.count
                    matched = True
                    break
            if not matched:
                lines.append(line)
            order_no = order["order_no"]
            if order_no is None:
                order_no = next_order_no(connection, order["order_date"])
            connection.execute(
                "UPDATE active_orders SET items = ?, order_no = ?, updated_at = ? WHERE id = ?",
                (json.dumps(lines), order_no, now, order["id"]),
            )
            order_id = order["id"]
            table_no = order["table_no"]
            is_parcel = order["is_parcel"]
        connection.commit()
        return order_summary(connection, order_id, order_no, "in_progress", lines, table_no, is_parcel)

def remove_item(item_id, label):
    label = clean_label(label)
    if item_id < 1:
        raise InvalidOrder()

    now = timestamp()
    with database() as connection:
        order = latest_draft(connection)
        if order is None:
            raise InvalidOrder()
        lines = []
        removed = False
        for existing in read_lines(order["items"]):
            same_line = (
                isinstance(existing, dict)
                and existing.get("item_id") == item_id
                and (existing.get("label") or None) == label
            )
            if same_line and not removed:
                removed = True
                continue
            lines.append(existing)
        if not removed:
            raise InvalidOrder()
        connection.execute(
            "UPDATE active_orders SET items = ?, updated_at = ? WHERE id = ?",
            (json.dumps(lines), now, order["id"]),
        )
        connection.commit()
        return order_summary(
            connection,
            order["id"],
            order["order_no"],
            "in_progress",
            lines,
            order["table_no"],
            order["is_parcel"],
        )

def set_seating(table_no, is_parcel):
    table_no, is_parcel = seating(table_no, is_parcel, require_table=False)
    now = timestamp()
    with database() as connection:
        order = latest_draft(connection)
        if order is None:
            raise InvalidOrder()
        connection.execute(
            "UPDATE active_orders SET table_no = ?, is_parcel = ?, updated_at = ? WHERE id = ?",
            (table_no, is_parcel, now, order["id"]),
        )
        connection.commit()
        return order_summary(
            connection,
            order["id"],
            order["order_no"],
            order["status"],
            read_lines(order["items"]),
            table_no,
            is_parcel,
        )

def place_order(table_no, is_parcel):
    table_no, is_parcel = seating(table_no, is_parcel, require_table=True)
    now = timestamp()
    with database() as connection:
        order = latest_draft(connection)
        if order is None or order["order_no"] is None:
            raise InvalidOrder()
        connection.execute(
            """
            UPDATE active_orders
            SET table_no = ?, is_parcel = ?, status = 'placed', placed_at = ?, updated_at = ?
            WHERE id = ?
            """,
            (table_no, is_parcel, now, now, order["id"]),
        )
        connection.commit()
