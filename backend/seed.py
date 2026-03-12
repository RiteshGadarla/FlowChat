import asyncio
import os
import uuid
import bcrypt
import asyncpg
from datetime import datetime
from dotenv import load_dotenv
from app.utils.mongo import db

load_dotenv()


async def reset_databases():
    user = os.getenv("POSTGRES_USER", "admin")
    password = os.getenv("POSTGRES_PASSWORD", "admin123")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    default_db = os.getenv("POSTGRES_DB", "postgres")

    dsn = f"postgresql://{user}:{password}@{host}:{port}/{default_db}"

    print("Connecting to postgres...")
    conn = await asyncpg.connect(dsn=dsn)

    try:
        print("Deleting all PostgreSQL databases...")

        pg_dbs = await conn.fetch(
            f"""
            SELECT datname 
            FROM pg_database 
            WHERE datistemplate = false 
            AND datname != '{default_db}';
            """
        )

        for record in pg_dbs:
            db_name = record["datname"]

            await conn.execute(f"""
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = '{db_name}'
                AND pid <> pg_backend_pid();
            """)

            await conn.execute(f'DROP DATABASE IF EXISTS "{db_name}";')

    finally:
        await conn.close()

    print("Deleting all MongoDB collections...")

    collections = await db.list_collection_names()
    for name in collections:
        await db[name].drop()


async def create_test_user():
    print("Creating test user...")

    await db["users"].delete_many({})

    username = "test"
    password = "1234"

    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password.encode(), salt).decode()

    user_doc = {
        "_id": str(uuid.uuid4()),
        "username": username,
        "password_hash": hashed_password,
        "allowed_datasets": [],
        "created_at": datetime.utcnow()
    }

    await db["users"].insert_one(user_doc)

    print("User created")


async def main():
    print("----- RESETTING DATABASES -----")
    await reset_databases()

    print("----- CREATING USER -----")
    await create_test_user()

    print("----- DONE -----")


if __name__ == "__main__":
    asyncio.run(main())