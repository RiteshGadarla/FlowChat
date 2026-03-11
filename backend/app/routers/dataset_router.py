import pandas as pd
import re
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Header
from sqlalchemy import text
from app.core.database import engine
from app.utils.llm import generate_gemini_response
from app.utils.mongo import insert_document
from typing import Optional

router = APIRouter()

def clean_column_name(name):
    """Convert column names to PostgreSQL friendly format"""
    name = str(name).strip().lower()
    name = re.sub(r'\s+', '_', name)
    name = re.sub(r'[^\w]', '', name)
    return name

def infer_postgres_type(series):
    """Infer PostgreSQL datatype from pandas series"""
    if pd.api.types.is_integer_dtype(series):
        if series.max() > 2147483647:
            return "BIGINT"
        return "INTEGER"
    if pd.api.types.is_float_dtype(series):
        return "DOUBLE PRECISION"
    if pd.api.types.is_bool_dtype(series):
        return "BOOLEAN"
    if pd.api.types.is_datetime64_any_dtype(series):
        return "TIMESTAMP"
    try:
        pd.to_datetime(series.dropna(), errors="raise", dayfirst=True)
        return "TIMESTAMP"
    except:
        pass

    max_len = series.dropna().astype(str).str.len().max()
    if pd.isna(max_len):
        return "TEXT"
    if max_len < 50:
        return "VARCHAR(50)"
    elif max_len < 255:
        return "VARCHAR(255)"
    else:
        return "TEXT"

def detect_primary_key(df):
    """Try detecting primary key column"""
    for col in df.columns:
        if "id" in col.lower() and df[col].is_unique:
            return col
    return None

def generate_indexes(columns):
    """Suggest useful indexes"""
    indexes = []
    for col in columns:
        if any(keyword in col for keyword in ["date", "type", "channel", "category", "status", "id"]):
            indexes.append(col)
    return indexes

from app.utils.jwt_handler import verify_token
from app.utils.mongo import get_document

def _get_user_id(authorization: Optional[str]) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    token = authorization.split(" ", 1)[1]
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user_id

@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    name: str = Form(...),
    description: Optional[str] = Form(None),
    authorization: Optional[str] = Header(None)
):
    user_id = _get_user_id(authorization)
    user_data = await get_document("users", {"_id": user_id})
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
        
    username = user_data.get("username", "user")

    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    
    try:
        import io
        import csv
        contents = await file.read()
        
        # Detect delimiter using python's built-in csv sniffer
        try:
            sample_text = contents[:10000].decode("utf-8", errors="ignore")
            sniffer = csv.Sniffer()
            dialect = sniffer.sniff(sample_text, delimiters=",\t;|")
            detected_delimiter = dialect.delimiter
        except Exception:
            # Fallback to comma if sniffing fails
            detected_delimiter = ','

        encodings = ["utf-8-sig", "utf-8", "latin1", "iso-8859-1", "cp1252"]
        df = None
        last_error = None
        
        # Try different encodings with C engine using the detected delimiter
        for enc in encodings:
            try:
                df = pd.read_csv(io.BytesIO(contents), encoding=enc, sep=detected_delimiter)
                break
            except Exception as e:
                last_error = e
                continue
                
        # If strict parsing failed (often due to unescaped internal commas dropping/breaking rows)
        if df is None:
            try:
                # Custom heuristic fallback to salvage unescaped jagged rows
                content_str = contents.decode("utf-8", errors="replace")
                lines = content_str.splitlines()
                reader = csv.reader(lines, delimiter=detected_delimiter)
                
                rows = list(reader)
                if not rows:
                    raise ValueError("Empty file")
                    
                header = rows[0]
                expected_len = len(header)
                fixed_rows = []
                
                for r in rows[1:]:
                    if not r: continue
                    if len(r) > expected_len:
                        diff = len(r) - expected_len
                        mid = expected_len // 2  # Target the middle
                        r = r[:mid] + [((detected_delimiter + " ") if detected_delimiter != '\t' else " ").join(r[mid:mid + diff + 1])] + r[mid + diff + 1:]
                    elif len(r) < expected_len:
                        r.extend([""] * (expected_len - len(r)))
                    fixed_rows.append(r)
                    
                df = pd.DataFrame(fixed_rows, columns=header)
                
                # Attempt to convert strings to numbers so inference works
                for col in df.columns:
                    # Ignore errors keeps it as string if it can't be converted
                    df[col] = pd.to_numeric(df[col], errors='ignore')
            except Exception as final_e:
                raise ValueError(f"Failed to decode the CSV file. Last parsing error: {str(last_error) or str(final_e)}")

        
        # Clean column names in df
        original_columns = list(df.columns)
        cleaned_columns = []
        seen_cols = set()
        unnamed_count = 1
        
        for c in original_columns:
            c_clean = clean_column_name(c)
            if not c_clean:
                c_clean = f"unnamed_col_{unnamed_count}"
                unnamed_count += 1
            
            # Ensure column names are unique
            base_clean = c_clean
            dup_counter = 1
            while c_clean in seen_cols:
                c_clean = f"{base_clean}_{dup_counter}"
                dup_counter += 1
            
            seen_cols.add(c_clean)
            cleaned_columns.append(c_clean)
            
        df.columns = cleaned_columns
        
        base_table_name = clean_column_name(name)
        table_name = f"{username}_{base_table_name}"
        
        # Generate schema
        column_definitions = []
        for col in df.columns:
            dtype = infer_postgres_type(df[col])
            
            # If we inferred TIMESTAMP and it's not already datetime dtype, convert it
            if dtype == "TIMESTAMP" and not pd.api.types.is_datetime64_any_dtype(df[col]):
                df[col] = pd.to_datetime(df[col], errors="coerce", dayfirst=True)
                
            column_definitions.append(f"    {col} {dtype}")
        
        pk_column = detect_primary_key(df)
        if pk_column:
            column_definitions.append(f"    PRIMARY KEY ({pk_column})")
            
        schema_sql = ",\n".join(column_definitions)
        create_table_sql = f"CREATE TABLE IF NOT EXISTS {table_name} (\n{schema_sql}\n);\n"
        
        index_columns = generate_indexes(cleaned_columns)
        index_queries = []
        for col in index_columns:
            if col != pk_column: # PK already has an index
                idx_name = f"idx_{table_name}_{col}"
                index_queries.append(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table_name}({col});")

        # Execute table creation
        with engine.begin() as conn:
            conn.execute(text(f"DROP TABLE IF EXISTS {table_name} CASCADE;"))
            conn.execute(text(create_table_sql))
            for idx_query in index_queries:
                conn.execute(text(idx_query))
                
            # PostgreSQL driver cannot handle NUL bytes in string columns
            for col in df.select_dtypes(include=['object', 'string']).columns:
                df[col] = df[col].apply(lambda x: x.replace('\x00', '') if isinstance(x, str) else x)

            # Insert data using pandas functionality
            df.to_sql(table_name, conn, if_exists='append', index=False)

        # Generate description using LLM
        schema_info = "\n".join([f"- {col}" for col in column_definitions])
        prompt = f"""
        You are a database documenter. 
        I have a new database table named '{table_name}'.
        User provided description (if any): {description or 'None'}
        Table schema/columns:
        {schema_info}
        
        Please generate a comprehensive but concise professional description for this dataset. 
        This description will be saved as metadata to help other agents understand what this data contains. 
        Only return the description text, nothing else.
        """
        
        try:
            llm_description = await generate_gemini_response(prompt)
            if not llm_description:
                llm_description = description or "Automatically generated schema for uploaded dataset."
        except Exception as llm_err:
            import logging
            logging.error(f"LLM description generation failed: {llm_err}")
            llm_description = description or f"Auto-configured table '{table_name}'."
            
        # Save to MongoDB
        dataset_meta = {
            "name": name,
            "table_name": table_name,
            "original_filename": file.filename,
            "user_description": description,
            "llm_description": llm_description.strip(),
            "columns": cleaned_columns,
            "row_count": len(df)
        }
        from app.utils.mongo import update_document
        await insert_document("datasets", dataset_meta)
        
        # Only attach to the current user's profile
        await update_document("users", {"_id": user_id}, {"allowed_datasets": table_name}, push=True)
        
        return {
            "success": True, 
            "message": f"Dataset {name} uploaded successfully.",
            "table_name": table_name,
            "description": dataset_meta["llm_description"]
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to process dataset: {str(e)}")
