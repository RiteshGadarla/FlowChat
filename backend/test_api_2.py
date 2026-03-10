import asyncio
import json
import logging
import sys
logging.basicConfig(level=logging.INFO, stream=sys.stdout)
from app.services.query_engine import process_chat_query

async def test():
    res = await process_chat_query("Sales", "show revenue trend by month")
    with open("api_2.txt", "w", encoding="utf-8") as f:
        f.write(json.dumps(res, indent=2))

if __name__ == "__main__":
    asyncio.run(test())
