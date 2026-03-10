import traceback
import sys
from app.core.database import engine
from sqlalchemy import text

try:
    with engine.connect() as conn:
        res = conn.execute(text("SELECT MIN(date), MAX(date) FROM tbl_sales_8a8831"))
        print(res.fetchall())
except Exception as e:
    traceback.print_exc()
