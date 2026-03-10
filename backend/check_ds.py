from app.core.database import SessionLocal, engine
from app.models.dataset_model import Dataset
from sqlalchemy import text

db = SessionLocal()
datasets = db.query(Dataset).all()
for d in datasets:
    print(d.name, d.table_name)
    try:
        with engine.connect() as conn:
            res = conn.execute(text(f"SELECT MIN(date), MAX(date) FROM {d.table_name}"))
            print("  Dates:", res.fetchall())
    except Exception as e:
        print("  Error:", e)
