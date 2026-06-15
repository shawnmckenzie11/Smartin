import os
import aiosqlite
from contextlib import asynccontextmanager

# Use persistent volume mount in production, local SQLite in development
DB_DIR = "/data"
DB_PATH = os.path.join(DB_DIR, "smartin.db") if os.path.exists(DB_DIR) else "smartin.db"

@asynccontextmanager
async def get_db():
    async with aiosqlite.connect(DB_PATH) as conn:
        conn.row_factory = aiosqlite.Row
        yield conn

async def init_tables():
    # Helper to initialize tables if they don't exist
    from db.init_sql import SCHEMA_SQL
    async with get_db() as db:
        await db.executescript(SCHEMA_SQL)
        await db.commit()
