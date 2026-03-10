import asyncpg
import os
import time
from dotenv import load_dotenv
from app.utils.logger import logger

load_dotenv()

async def execute_async_query(query: str, database_name: str, *args):
    """
    Executes a given asynchronous query using asyncpg and returns the output.
    Can handle single or multiple arguments for parameterized execution.
    """
    user = os.getenv("POSTGRES_USER", "admin")
    password = os.getenv("POSTGRES_PASSWORD", "admin123")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    # All dynamically uploaded CSV datasets go automatically into the primary 'postgres' database
    database = os.getenv("POSTGRES_DB", "postgres")

    dsn = f"postgresql://{user}:{password}@{host}:{port}/{database}"

    # Create connection
    conn = await asyncpg.connect(dsn=dsn)
    
    try:
        start_time = time.time()
        # Fetch data based on the query executed
        results = await conn.fetch(query, *args)
        end_time = time.time()
        logger.info(f"SQL execution time for '{query[:50]}...': {end_time - start_time:.4f} seconds")
        
        import decimal
        import datetime
        output = []
        for record in results:
            d = dict(record)
            for k, v in d.items():
                if isinstance(v, decimal.Decimal):
                    d[k] = float(v)
                elif isinstance(v, (datetime.date, datetime.datetime)):
                    d[k] = v.isoformat()
            output.append(d)
        return output
        
    except Exception as e:
        logger.error(f"Error executing raw async query: {e}")
        return None
        
    finally:
        # Close connection to release resources
        await conn.close()

async def get_table_schema_description(database_name: str) -> str:
    """
    Retrieves the table names, column names, and data types for the given Postgres database.
    """
    from app.utils.mongo import get_document
    
    # Identify which actual PostgreSQL tables belong to this conceptual 'database'
    target_tables = []
    
    # 1. Check if it's a multi-table database like 'amazon_analytics' seeded natively
    meta = await get_document("db_metadata", {"_id": database_name})
    if meta and "tables" in meta:
        target_tables = meta["tables"]
    
    # 2. Check if it's a single-table uploaded dataset
    if not target_tables:
        dataset = await get_document("datasets", {"table_name": database_name})
        if dataset and "table_name" in dataset:
            target_tables = [dataset["table_name"]]
            
    # Fallback to the requested name directly if neither matched
    if not target_tables:
        target_tables = [database_name]
        
    # Format for SQL IN clause safely
    in_clause = ", ".join([f"'{t}'" for t in target_tables])
    
    query = f"""
    SELECT table_name, column_name, data_type 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name IN ({in_clause})
    ORDER BY table_name, ordinal_position;
    """
    
    user = os.getenv("POSTGRES_USER", "admin")
    password = os.getenv("POSTGRES_PASSWORD", "admin123")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    database = os.getenv("POSTGRES_DB", "postgres")
    
    dsn = f"postgresql://{user}:{password}@{host}:{port}/{database}"
    
    try:
        conn = await asyncpg.connect(dsn=dsn)
        results = await conn.fetch(query)
        await conn.close()
        
        if not results:
            return "No tables found in public schema."
            
        schema_dict = {}
        for record in results:
            t_name = record['table_name']
            c_name = record['column_name']
            d_type = record['data_type']
            
            if t_name not in schema_dict:
                schema_dict[t_name] = []
            schema_dict[t_name].append(f"{c_name} ({d_type})")
            
        schema_lines = []
        for t_name, cols in schema_dict.items():
            schema_lines.append(f"Table: {t_name}")
            schema_lines.append("Columns: " + ", ".join(cols))
            schema_lines.append("")
            
        return "\n".join(schema_lines)
    except Exception as e:
        logger.error(f"Error fetching schema: {e}")
        return f"Error fetching schema: {str(e)}"
