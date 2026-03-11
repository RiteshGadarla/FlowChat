import asyncio
import os
import subprocess
import asyncpg
from dotenv import load_dotenv

load_dotenv()

async def delete_all_databases():
    from app.utils.mongo import db
    
    user = os.getenv("POSTGRES_USER", "admin")
    password = os.getenv("POSTGRES_PASSWORD", "admin123")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    default_db = os.getenv("POSTGRES_DB", "postgres")
    
    dsn_default = f"postgresql://{user}:{password}@{host}:{port}/{default_db}"
    
    print("Connecting to default postgres database...")
    try:
        conn = await asyncpg.connect(dsn=dsn_default)
    except Exception as e:
        print(f"Could not connect to postgres: {e}")
        return

    # Fetch all databases to drop (from metadata, postgres, and hardcoded)
    try:
        # We also want to drop the amazon_analytics database if it's there
        db_names_to_drop = ["amazon_analytics"]
        
        # Add from MongoDB metadata
        metadata_cursor = db["db_metadata"].find({})
        async for md in metadata_cursor:
            if md["_id"] not in db_names_to_drop:
                db_names_to_drop.append(md["_id"])
                
        # Add all user-created databases directly from Postgres
        pg_dbs = await conn.fetch(f"SELECT datname FROM pg_database WHERE datistemplate = false AND datname != '{default_db}';")
        for pg_db in pg_dbs:
            db_name = pg_db['datname']
            if db_name not in db_names_to_drop:
                db_names_to_drop.append(db_name)
        
        for db_name in db_names_to_drop:
            print(f"Dropping PG database: {db_name}")
            # Terminate active connections
            await conn.execute(f"""
                SELECT pg_terminate_backend(pg_stat_activity.pid)
                FROM pg_stat_activity
                WHERE pg_stat_activity.datname = '{db_name}'
                  AND pid <> pg_backend_pid();
            """)
            await conn.execute(f'DROP DATABASE IF EXISTS "{db_name}";')
    except Exception as e:
        print(f"Error dropping PG databases: {e}")
    finally:
        await conn.close()

    print("Dropping all MongoDB collections...")
    try:
        collection_names = await db.list_collection_names()
        for coll_name in collection_names:
            print(f"Dropping collection {coll_name}")
            await db[coll_name].drop()
    except Exception as e:
        print(f"Error dropping MongoDB collections: {e}")

if __name__ == "__main__":
    print("--- Starting Seed All Cleanup ---")
    asyncio.run(delete_all_databases())
    
    print("--- Running seed_test_user.py ---")
    subprocess.run(["python", "seed/seed_test_user.py"])
    
    print("--- Running seed.py ---")
    subprocess.run(["python", "seed/seed.py"])
    
    print("--- Seed All Complete ---")
