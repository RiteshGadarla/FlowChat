from app.core.database import SessionLocal
from sqlalchemy import text

db = SessionLocal()
db.execute(text("ALTER TABLE tbl_sales_8a8831 ALTER COLUMN date TYPE DATE USING TO_DATE(date, 'DD-MM-YYYY')"))
db.commit()
print("Success")
