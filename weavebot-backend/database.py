import motor.motor_asyncio
from dotenv import load_dotenv
import os

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME   = os.getenv("DB_NAME", "weavebot")

client = None
db     = None

async def connect_db():
    global client, db
    if client is not None and db is not None:
        return db

    client = motor.motor_asyncio.AsyncIOMotorClient(MONGO_URI)
    db = client[DB_NAME]
    print(f"✓ MongoDB connected → {DB_NAME}")
    return db

async def close_db():
    global client, db
    if client:
        client.close()
    client = None
    db = None

async def ensure_db():
    if db is None:
        await connect_db()
    return db

def get_db():
    return db