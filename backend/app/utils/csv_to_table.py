import pandas as pd
from app.core.database import engine

def process_csv_to_table(file_obj, filename: str) -> str:
    # Read CSV
    df = pd.read_csv(file_obj)
    
    # Clean column names
    df.columns = [str(c).lower().replace(" ", "*").replace("-", "*") for c in df.columns]
    
    # Fix date columns
    if "date" in df.columns:
        df["date"] = pd.to_datetime(
            df["date"],
            dayfirst=True,
            errors="coerce"
        )
    
    # Generate table name
    table_name = filename.replace(".csv", "").lower()
    
    # Store data
    df.to_sql(table_name, engine, if_exists="replace", index=False)
    
    return table_name
