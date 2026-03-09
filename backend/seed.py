import asyncio
import os
import random
from datetime import datetime, timedelta
from faker import Faker
import asyncpg
from app.utils.mongo import insert_document, get_document
from dotenv import load_dotenv

load_dotenv()

TARGET_DB = "amazon_analytics"

async def create_database_if_not_exists():
    """Connects to the default postgres DB to create the target database."""
    user = os.getenv("POSTGRES_USER", "admin")
    password = os.getenv("POSTGRES_PASSWORD", "admin123")
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5432")
    default_db = os.getenv("POSTGRES_DB", "postgres")

    dsn_default = f"postgresql://{user}:{password}@{host}:{port}/{default_db}"
    conn = await asyncpg.connect(dsn=dsn_default)
    
    # Check if exists
    exists = await conn.fetchval(f"SELECT 1 FROM pg_database WHERE datname='{TARGET_DB}'")
    if not exists:
        print(f"Creating database {TARGET_DB}...")
        await conn.execute(f'CREATE DATABASE "{TARGET_DB}"')
    
    await conn.close()
    return f"postgresql://{user}:{password}@{host}:{port}/{TARGET_DB}"

async def create_tables(conn):
    print("Creating tables...")
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS customers (
            customer_id SERIAL PRIMARY KEY,
            name TEXT,
            email TEXT,
            country TEXT,
            signup_date TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS sellers (
            seller_id SERIAL PRIMARY KEY,
            seller_name TEXT,
            country TEXT,
            rating FLOAT
        );
        
        CREATE TABLE IF NOT EXISTS products (
            product_id SERIAL PRIMARY KEY,
            product_name TEXT,
            category TEXT,
            price FLOAT,
            seller_id INT REFERENCES sellers(seller_id),
            created_at TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS orders (
            order_id SERIAL PRIMARY KEY,
            customer_id INT REFERENCES customers(customer_id),
            order_date TIMESTAMP,
            total_amount FLOAT
        );
        
        CREATE TABLE IF NOT EXISTS order_items (
            order_item_id SERIAL PRIMARY KEY,
            order_id INT REFERENCES orders(order_id),
            product_id INT REFERENCES products(product_id),
            quantity INT,
            price FLOAT
        );
        
        CREATE TABLE IF NOT EXISTS reviews (
            review_id SERIAL PRIMARY KEY,
            product_id INT REFERENCES products(product_id),
            customer_id INT REFERENCES customers(customer_id),
            rating INT,
            review_text TEXT,
            review_date TIMESTAMP
        );
    """)

async def seed_data(conn):
    fake = Faker()
    
    print("Generating fake data...")
    
    # Customers: ~500
    customers = []
    for _ in range(500):
        signup_date = datetime.now() - timedelta(days=random.randint(0, 3 * 365))
        customers.append((fake.name(), fake.email(), fake.country(), signup_date))
    await conn.executemany("INSERT INTO customers (name, email, country, signup_date) VALUES ($1, $2, $3, $4)", customers)
    print("Inserted 500 customers")
    
    # Sellers: ~50
    sellers = []
    for _ in range(50):
        sellers.append((fake.company(), fake.country(), round(random.uniform(3.0, 5.0), 1)))
    await conn.executemany("INSERT INTO sellers (seller_name, country, rating) VALUES ($1, $2, $3)", sellers)
    print("Inserted 50 sellers")
    
    # Products: ~1000
    categories = ["electronics", "clothing", "books", "home", "toys"]
    products = []
    for _ in range(1000):
        price = round(random.uniform(5.0, 500.0), 2)
        seller_id = random.randint(1, 50)
        created_at = datetime.now() - timedelta(days=random.randint(0, 2 * 365))
        products.append((fake.word().capitalize() + " " + fake.word(), random.choice(categories), price, seller_id, created_at))
    await conn.executemany("INSERT INTO products (product_name, category, price, seller_id, created_at) VALUES ($1, $2, $3, $4, $5)", products)
    print("Inserted 1000 products")

    # Orders: ~2000
    orders = []
    for _ in range(2000):
        customer_id = random.randint(1, 500)
        order_date = datetime.now() - timedelta(days=random.randint(0, 365)) # past year
        orders.append((customer_id, order_date, 0.0)) # total amount updated later
    await conn.executemany("INSERT INTO orders (customer_id, order_date, total_amount) VALUES ($1, $2, $3)", orders)
    
    # Order Items: ~5000
    # Pre-fetch product prices
    product_prices = {row['product_id']: row['price'] for row in await conn.fetch("SELECT product_id, price FROM products")}
    
    order_items = []
    order_totals = {i: 0.0 for i in range(1, 2001)}
    
    for _ in range(5000):
        order_id = random.randint(1, 2000)
        product_id = random.randint(1, 1000)
        qty = random.randint(1, 5)
        price = product_prices[product_id] * qty
        
        order_totals[order_id] += price
        order_items.append((order_id, product_id, qty, product_prices[product_id]))
        
    await conn.executemany("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)", order_items)
    
    # Update order totals
    totals_update = [(total, oid) for oid, total in order_totals.items()]
    await conn.executemany("UPDATE orders SET total_amount = $1 WHERE order_id = $2", totals_update)
    print("Inserted 2000 orders and 5000 order items")
    
    # Reviews: ~3000
    reviews = []
    for _ in range(3000):
        product_id = random.randint(1, 1000)
        customer_id = random.randint(1, 500)
        rating = random.randint(1, 5)
        review_date = datetime.now() - timedelta(days=random.randint(0, 365))
        reviews.append((product_id, customer_id, rating, fake.sentence(), review_date))
    await conn.executemany("INSERT INTO reviews (product_id, customer_id, rating, review_text, review_date) VALUES ($1, $2, $3, $4, $5)", reviews)
    print("Inserted 3000 reviews")

async def register_metadata():
    metadata = {
        "_id": TARGET_DB, # Use db name as key
        "name": TARGET_DB,
        "description": "Simulated Amazon ecommerce analytics database containing customers, sellers, products, orders, and reviews.",
        "tables": ["customers", "sellers", "products", "orders", "order_items", "reviews"]
    }
    # Check if exists
    existing = await get_document("db_metadata", {"_id": TARGET_DB})
    if not existing:
        await insert_document("db_metadata", metadata)
        print("Inserted database metadata into MongoDB.")
    else:
        # Update existing
        from app.utils.mongo import update_document
        await update_document("db_metadata", {"_id": TARGET_DB}, metadata)
        print("Updated database metadata in MongoDB.")

async def main():
    dsn = await create_database_if_not_exists()
    conn = await asyncpg.connect(dsn=dsn)
    
    try:
        # Check if already populated by seeing if customers has data
        tables_exist = False
        try:
            await conn.fetchval("SELECT 1 FROM customers LIMIT 1")
            tables_exist = True
        except asyncpg.exceptions.UndefinedTableError:
            pass
            
        if not tables_exist:
            await create_tables(conn)
            await seed_data(conn)
            print("Database seeded successfully")
            print("Tables created: customers, sellers, products, orders, order_items, reviews")
            print("Records inserted: ~11k rows")
        else:
            print(f"Database {TARGET_DB} already appears to be seeded.")
        
        await register_metadata()
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(main())
