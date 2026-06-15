# tests/test_api.py
import pytest
import os
import sqlite3
from fastapi.testclient import TestClient
from main import app
from db.database import init_tables, DB_PATH

# Hashed token for "sk-smartin-testkey"
TEST_TOKEN_HASH = "c71478936feb36a0d207477b801b757b90fee7b01a6700b89c44f14e4421c44c"

@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    # Make sure tables exist
    import asyncio
    asyncio.run(init_tables())
    
    # Seed the test token in api_keys table synchronously using sqlite3
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM api_keys")
    cursor.execute("DELETE FROM reagents")
    cursor.execute(
        "INSERT INTO api_keys (lab_id, token_hash, label, active) VALUES (?, ?, ?, ?)",
        ("test_lab_123", TEST_TOKEN_HASH, "Test Key", 1)
    )
    conn.commit()
    conn.close()
    yield

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

def test_unauthorized_access(client):
    payload = {
        "email": {
            "subject": "Need catalog #140675",
            "sender": {"name": "Alice", "address": "alice@lab.org"},
            "recipients": ["pi@lab.org"],
            "cc": [],
            "body_text": "Order ThermoFisher catalog #140675 plates.",
            "body_html": "",
            "received_at": "2026-06-15T12:00:00Z",
            "attachment_names": [],
            "message_id": "msg-111"
        },
        "lab_context": {},
        "source": "outlook_addin",
        "version": "1.0.0"
    }
    # No authorization header (should raise 401 now)
    response = client.post("/v1/ingest/email", json=payload)
    assert response.status_code == 401

    # Invalid token header
    response = client.post(
        "/v1/ingest/email", 
        json=payload, 
        headers={"Authorization": "Bearer sk-invalid-key"}
    )
    assert response.status_code == 401

def test_ingest_email_reagent_order_success(client):
    payload = {
        "email": {
            "subject": "Order ThermoFisher plates",
            "sender": {"name": "Alice", "address": "alice@lab.org"},
            "recipients": ["pi@lab.org"],
            "cc": [],
            "body_text": "Hi, please order 5 packs of ThermoFisher culture plates catalog #140675.",
            "body_html": "",
            "received_at": "2026-06-15T12:00:00Z",
            "attachment_names": [],
            "message_id": "msg-222"
        },
        "lab_context": {},
        "source": "outlook_addin",
        "version": "1.0.0"
    }
    
    response = client.post(
        "/v1/ingest/email", 
        json=payload, 
        headers={"Authorization": "Bearer sk-smartin-testkey"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["classification"] == "reagent_order_request"
    assert len(data["warnings"]) == 0
    assert len(data["actions"]) > 0
    assert data["actions"][0]["status"] == "pending"

def test_ingest_email_duplicate_warning(client):
    # 1. Manually insert an existing order into the database reagents table synchronously
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO reagents (lab_id, catalog_number, vendor, product_name, ordered_by, ordered_date, status, location) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        ("test_lab_123", "140675", "ThermoFisher", "Culture Plates", "Bob", "2026-06-12", "ordered", "-80C Shelf B4")
    )
    conn.commit()
    conn.close()
    
    # 2. Ingest the same catalog number request again
    payload = {
        "email": {
            "subject": "Order ThermoFisher plates",
            "sender": {"name": "Alice", "address": "alice@lab.org"},
            "recipients": ["pi@lab.org"],
            "cc": [],
            "body_text": "Hi, please order 5 packs of ThermoFisher culture plates catalog #140675.",
            "body_html": "",
            "received_at": "2026-06-15T12:00:00Z",
            "attachment_names": [],
            "message_id": "msg-333"
        },
        "lab_context": {},
        "source": "outlook_addin",
        "version": "1.0.0"
    }
    
    response = client.post(
        "/v1/ingest/email", 
        json=payload, 
        headers={"Authorization": "Bearer sk-smartin-testkey"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["classification"] == "reagent_order_request"
    
    # 3. Assert warning fires and status transitions to requires_review
    assert len(data["warnings"]) > 0
    assert "Duplicate order risk" in data["warnings"][0]
    assert "140675" in data["warnings"][0]
    assert data["actions"][0]["status"] == "requires_review"
