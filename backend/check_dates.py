import asyncio
from app.services.query_engine import execute_sql
from app.core.database import SessionLocal, engine
from sqlalchemy import text
import sys

def test():
    with engine.connect() as conn:
        res = conn.execute(text("SELECT MIN(date), MAX(date) FROM sales"))
        print(res.fetchall())

if __name__ == "__main__":
    test()
