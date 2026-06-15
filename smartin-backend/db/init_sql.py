# db/init_sql.py

SCHEMA_SQL = """
-- Reagent and supply inventory
CREATE TABLE IF NOT EXISTS reagents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lab_id TEXT NOT NULL,
    catalog_number TEXT NOT NULL,
    vendor TEXT,
    product_name TEXT,
    quantity INTEGER DEFAULT 1,
    unit TEXT,
    ordered_by TEXT,
    ordered_date TEXT,
    received_date TEXT,
    expiry_date TEXT,
    status TEXT DEFAULT 'ordered', -- ordered | received | low_stock | expired
    location TEXT,                 -- e.g. "-80C Shelf B4"
    grant_code TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- API key management
CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lab_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    label TEXT,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Equipment calendar (stub — expand per lab's equipment)
CREATE TABLE IF NOT EXISTS equipment_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lab_id TEXT NOT NULL,
    equipment_name TEXT NOT NULL,
    booked_by TEXT,
    start_datetime TEXT,
    end_datetime TEXT,
    protocol_name TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"""
