import sqlite3
from pathlib import Path

database = Path(__file__).resolve().parent / "Database" / "runway-food-court.db"

def connect():
    connection = sqlite3.connect(database)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection
