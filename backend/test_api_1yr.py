import asyncio
import json
import logging
import sys
logging.basicConfig(level=logging.INFO, stream=sys.stdout)
from app.services.query_engine import process_chat_query

async def test():
    res = await process_chat_query("Sales", "give ROI analysis of last 1 year")
    with open("err_log_1yr.txt", "w", encoding="utf-8") as f:
        f.write(str(res))

if __name__ == "__main__":
    asyncio.run(test())
