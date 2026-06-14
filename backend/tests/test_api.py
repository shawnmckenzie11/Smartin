# backend/tests/test_api.py
import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_email_ingestion_procurement(client):
    payload = {
        "sender": "postdoc.alice@hospital.org",
        "recipient": "dr.mckenzie@hospital.org",
        "subject": "Order ThermoFisher plates",
        "body": "Hi, please order 5 packs of ThermoFisher culture plates catalog #140675 at $85.00 each."
    }
    response = client.post("/api/emails/ingest", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["message"] == "Email ingested successfully"
    assert data["email"]["category"] == "Admin Busywork"
    assert data["action"] is not None
    assert data["action"]["type"].lower() == "procurement"
    assert data["action"]["payload"]["vendor"] == "ThermoFisher"
    assert len(data["action"]["payload"]["items"]) == 1

def test_email_ingestion_scheduling(client):
    payload = {
        "sender": "dean.office@hospital.org",
        "recipient": "dr.mckenzie@hospital.org",
        "subject": "Schedule space review",
        "body": "Dear Dr. McKenzie, let's schedule a Zoom check-in meeting next Tuesday morning."
    }
    response = client.post("/api/emails/ingest", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["email"]["category"] == "Admin Busywork"
    assert data["action"]["type"].lower() == "scheduling"

def test_email_ingestion_urgent(client):
    payload = {
        "sender": "safety.officer@hospital.org",
        "recipient": "dr.mckenzie@hospital.org",
        "subject": "URGENT: Water leak in -80 freezer room",
        "body": "There is an immediate water leak flooding the floor near the -80C freezer. Please check."
    }
    response = client.post("/api/emails/ingest", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["email"]["category"] == "Urgent"
    assert data["action"] is None

def test_chat_advisor(client):
    payload = {
        "messages": [
            {"role": "user", "content": "How do I get vendor start-up discounts?"}
        ]
    }
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "response" in data
    assert len(data["response"]) > 0

def test_get_protocols(client):
    response = client.get("/api/protocols")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 3
    assert data[0]["name"] is not None

def test_get_tasks(client):
    response = client.get("/api/tasks")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 4

def test_create_task(client):
    payload = {
        "title": "Clean biosafety cabinet filtration grids",
        "project": "Maintenance",
        "assigned_to": "Bob",
        "due_date": "2026-06-30"
    }
    response = client.post("/api/tasks", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["message"] == "Task created"
    assert data["task"]["title"] == "Clean biosafety cabinet filtration grids"

def test_update_item_quantity(client):
    # Get seeded item
    inventory_res = client.get("/api/inventory")
    items = inventory_res.json()
    assert len(items) > 0
    item = items[0]
    initial_qty = item["quantity"]
    
    # Increment
    response = client.put(f"/api/inventory/{item['id']}/quantity", json={"change": 1})
    assert response.status_code == 200
    data = response.json()
    assert data["item"]["quantity"] == initial_qty + 1

