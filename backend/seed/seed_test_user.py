import asyncio
import uuid
import bcrypt
from datetime import datetime
from app.utils.mongo import db

async def seed_user():
    username = "test"
    password = "1234"
    
    # Check if user exists
    
    # Delete all users before creating new one
    print("Deleting all existing users...")
    await db["users"].delete_many({})
    
    user = await db["users"].find_one({"username": username})
    
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')
    allowed_datasets = ["amazon_analytics"]
    
    if user:
        # Update existing user
        await db["users"].update_one(
            {"username": username},
            {"$set": {
                "password_hash": hashed_password,
                "allowed_datasets": allowed_datasets
            }}
        )
        print(f"Updated user '{username}' with allowed datasets: {allowed_datasets}")
    else:
        # Create new user
        new_user = {
            "_id": str(uuid.uuid4()),
            "username": username,
            "password_hash": hashed_password,
            "allowed_datasets": allowed_datasets,
            "created_at": datetime.utcnow()
        }
        await db["users"].insert_one(new_user)
        print(f"Created user '{username}' with allowed datasets: {allowed_datasets}")

if __name__ == "__main__":
    asyncio.run(seed_user())
