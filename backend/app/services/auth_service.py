import uuid
import bcrypt
from datetime import datetime
from app.utils.mongo import get_document, insert_document, update_document
from app.utils.jwt_handler import create_token
from app.utils.logger import logger


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


async def login_user(username: str, password: str) -> dict | None:
    """
    Logs in a user. Creates the user if they do not exist (demo mode).
    Returns a dict with access_token, username, allowed_datasets or None on bad credentials.
    """
    user = await get_document("users", {"username": username})

    if user is None:
        # Auto-register for demo convenience
        user_id = str(uuid.uuid4())
        new_user = {
            "_id": user_id,
            "username": username,
            "password_hash": hash_password(password),
            "allowed_datasets": [],
            "created_at": datetime.utcnow(),
        }
        await insert_document("users", new_user)
        logger.info(f"Auto-registered new user: {username}")
        token = create_token(user_id)
        return {"access_token": token, "username": username, "allowed_datasets": []}

    if not verify_password(password, user["password_hash"]):
        return None

    token = create_token(str(user["_id"]))
    return {"access_token": token, "username": username, "allowed_datasets": user.get("allowed_datasets", [])}
