# app/models.py
import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import String, DateTime, Boolean, Integer, Float, JSON, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class Email(Base):
    __tablename__ = "emails"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    sender: Mapped[str] = mapped_column(String)
    recipient: Mapped[str] = mapped_column(String)
    subject: Mapped[str] = mapped_column(String)
    body: Mapped[str] = mapped_column(String)
    received_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    category: Mapped[str] = mapped_column(String)  # Urgent, Admin Busywork, Important, Junk, Other
    is_reviewed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Action(Base):
    __tablename__ = "actions"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    email_id: Mapped[Optional[str]] = mapped_column(String, ForeignKey("emails.id"), nullable=True)
    type: Mapped[str] = mapped_column(String)  # Procurement, Scheduling, Onboarding, Expense, Reply Draft
    status: Mapped[str] = mapped_column(String, default="Pending")  # Pending, Approved, Rejected, Executed
    payload: Mapped[Dict[str, Any]] = mapped_column(JSON, default=dict)
    result: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String)
    vendor: Mapped[str] = mapped_column(String)
    catalog_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String, default="Draft")  # Draft, Ordered, Received
    requested_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ordered_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Protocol(Base):
    __tablename__ = "protocols"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String)
    description: Mapped[str] = mapped_column(String)
    steps: Mapped[Dict[str, Any]] = mapped_column(JSON)  # JSON list of strings: ["Step 1", "Step 2"]
    timers: Mapped[Dict[str, Any]] = mapped_column(JSON)  # JSON list of integers: [0, 1800] (in seconds)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class LabTask(Base):
    __tablename__ = "lab_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String)
    project: Mapped[str] = mapped_column(String)
    status: Mapped[str] = mapped_column(String, default="Pending")  # Pending, In Progress, Completed
    assigned_to: Mapped[str] = mapped_column(String)
    due_date: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

