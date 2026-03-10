import asyncio
from app.services.query_engine import process_chat_query

async def main():
    res = await process_chat_query("tbl_sales_8a8831", "give ROI analysis of last 6 months")
    print(res)

if __name__ == "__main__":
    asyncio.run(main())
