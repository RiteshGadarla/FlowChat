import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017/conversational_bi")
client = AsyncIOMotorClient(MONGO_URL)
db = client.get_database() # Uses db name from URL

async def insert_document(collection_name: str, document: dict) -> str:
    """Inserts a single document and returns the inserted ID."""
    collection = db[collection_name]
    result = await collection.insert_one(document)
    return str(result.inserted_id)

async def update_document(collection_name: str, query: dict, update_data: dict, push: bool = False):
    """Updates documents matching the query."""
    collection = db[collection_name]
    if push:
        await collection.update_many(query, {"$addToSet": update_data})
    else:
        await collection.update_many(query, {"$set": update_data})

async def get_document(collection_name: str, query: dict) -> dict:
    """Gets a single document matching the query."""
    collection = db[collection_name]
    return await collection.find_one(query)

async def get_documents(collection_name: str, query: dict) -> list:
    """Gets all documents matching the query."""
    collection = db[collection_name]
    cursor = collection.find(query)
    return await cursor.to_list(length=None)
