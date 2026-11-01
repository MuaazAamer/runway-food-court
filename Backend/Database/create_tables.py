import sqlite3
from pathlib import Path

database = Path(__file__).resolve().parent / "runway-food-court.db"
create_categories = """
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    is_active INTEGER NOT NULL
);
"""
create_items = """
CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY,
    category_id INTEGER NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    track_stock INTEGER NOT NULL,
    is_active INTEGER NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories (id)
);
"""
create_item_price = """
CREATE TABLE IF NOT EXISTS item_price (
    id INTEGER PRIMARY KEY,
    item_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    price INTEGER NOT NULL,
    is_active INTEGER NOT NULL,
    FOREIGN KEY (item_id) REFERENCES items (id)
);
"""

create_table_credentials= """
CREATE TABLE IF NOT EXISTS credentials (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
);
"""

create_table_active_orders = """
CREATE TABLE IF NOT EXISTS active_orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_date  TEXT    NOT NULL,
    order_no    INTEGER,
    items       TEXT    NOT NULL DEFAULT '[]',
    table_no    INTEGER,
    is_parcel   INTEGER NOT NULL DEFAULT 0,
    status      TEXT    NOT NULL DEFAULT 'in_progress',
    created_at  TEXT    NOT NULL,
    placed_at   TEXT,
    updated_at  TEXT    NOT NULL,
    UNIQUE (order_date, order_no),
    CHECK (order_no IS NULL OR order_no >= 1),
    CHECK (status IN ('in_progress', 'placed')),
    CHECK (is_parcel IN (0, 1)),
    CHECK (table_no BETWEEN 1 AND 12 OR table_no IS NULL),
    CHECK (
        status = 'in_progress'
        OR (order_no IS NOT NULL AND placed_at IS NOT NULL)
    )
);
"""

create_table_completed_orders = """
CREATE TABLE IF NOT EXISTS completed_orders (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    order_date    TEXT    NOT NULL,
    order_no      INTEGER NOT NULL,
    table_no      INTEGER,
    is_parcel     INTEGER NOT NULL,
    total         INTEGER NOT NULL,
    placed_at     TEXT    NOT NULL,
    completed_at  TEXT    NOT NULL,
    UNIQUE (order_date, order_no),
    CHECK (order_no >= 1),
    CHECK (is_parcel IN (0, 1)),
    CHECK (total >= 0)
);
"""

create_tables_completed_orders_items = """
CREATE TABLE IF NOT EXISTS completed_order_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id    INTEGER NOT NULL REFERENCES completed_orders(id),
    item_id     INTEGER NOT NULL REFERENCES items(id),
    item_name   TEXT    NOT NULL,
    label       TEXT,
    qty         INTEGER NOT NULL DEFAULT 0,
    count       INTEGER NOT NULL DEFAULT 0,
    unit_price  INTEGER NOT NULL,
    line_total  INTEGER NOT NULL,
    CHECK (qty >= 0 AND count >= 0),
    CHECK (qty > 0 OR count > 0)
);
"""

create_table_stock_movements = """
CREATE TABLE IF NOT EXISTS stock_movements (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id          INTEGER NOT NULL REFERENCES items(id),
    quantity_change  INTEGER NOT NULL,
    type             TEXT    NOT NULL,
    movement_date    TEXT    NOT NULL,
    order_id         INTEGER REFERENCES completed_orders(id),
    note             TEXT,
    created_at       TEXT    NOT NULL,
    CHECK (type IN ('RESTOCK', 'SALE', 'SALE_REVERSAL', 'CORRECTION')),
    CHECK (quantity_change != 0)
);
"""

create_indexes = """
CREATE INDEX IF NOT EXISTS idx_active_orders_date    ON active_orders(order_date);
CREATE INDEX IF NOT EXISTS idx_completed_orders_date ON completed_orders(order_date);
CREATE INDEX IF NOT EXISTS idx_completed_items_order ON completed_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_stock_item            ON stock_movements(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_date            ON stock_movements(movement_date);
"""

connection = sqlite3.connect(database)
try:
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute(create_categories)
    connection.execute(create_items)
    connection.execute(create_item_price)
    connection.execute(create_table_credentials)
    connection.execute(create_table_active_orders)
    connection.execute(create_table_completed_orders)
    connection.execute(create_tables_completed_orders_items)
    connection.execute(create_table_stock_movements)
    connection.executescript(create_indexes)
    connection.commit()
finally:
    connection.close()
