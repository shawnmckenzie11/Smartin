# app/main.py
import logging
from contextlib import asynccontextmanager
from typing import List, Optional
from pydantic import BaseModel, Field
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, desc

from app.config import settings
from app.database import init_db, get_db
from app.models import Email, Action, InventoryItem, Protocol, LabTask
from app.classification import classify_email
from app.automation import execute_action
from app.wisdom import chat_with_smartin

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite database schema
    logger.info("Initializing database schema...")
    await init_db()
    yield
    logger.info("Shutting down...")

app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for Smartin: Smart Lab Tech Assistant",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Schemas
class EmailIngestRequest(BaseModel):
    sender: str
    recipient: str = "dr.mckenzie@universityhospital.org"
    subject: str
    body: str

class CategoryUpdateRequest(BaseModel):
    category: str

class InventoryCreateRequest(BaseModel):
    name: str
    vendor: str
    catalog_number: Optional[str] = None
    quantity: int = 1
    price: Optional[float] = None
    status: str = "Draft"

class InventoryUpdateRequest(BaseModel):
    status: str

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[ChatMessage]

class TaskCreateRequest(BaseModel):
    title: str
    project: str
    assigned_to: str
    due_date: str
    status: str = "Pending"

class TaskUpdateRequest(BaseModel):
    status: str

class QuantityUpdateRequest(BaseModel):
    change: int  # +1 or -1

# Routes
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "database": "connected"}

@app.post("/api/emails/ingest")
async def ingest_email(request: EmailIngestRequest, db: AsyncSession = Depends(get_db)):
    logger.info(f"Ingesting email from {request.sender}: '{request.subject}'")
    try:
        # 1. Run LLM/Rule-based classification
        classification = await classify_email(
            sender=request.sender,
            subject=request.subject,
            body=request.body
        )
        
        category = classification.get("category", "Other")
        reason = classification.get("reason", "")
        busywork_details = classification.get("busywork_details")
        proposed_email_draft = classification.get("proposed_email_draft", "")

        # 2. Save Email to Database
        db_email = Email(
            sender=request.sender,
            recipient=request.recipient,
            subject=request.subject,
            body=request.body,
            category=category,
            is_reviewed=False
        )
        db.add(db_email)
        await db.flush()  # Populates db_email.id
        
        # 3. If Admin Busywork, create Action Proposal
        db_action = None
        if category == "Admin Busywork" and busywork_details:
            # Inject email draft into payload
            action_type = busywork_details.get("type", "Reply Draft")
            payload = {**busywork_details, "proposed_email_draft": proposed_email_draft, "requested_by": request.sender}
            
            db_action = Action(
                email_id=db_email.id,
                type=action_type,
                status="Pending",
                payload=payload
            )
            db.add(db_action)
            await db.flush()
            
        await db.commit()
        
        return {
            "message": "Email ingested successfully",
            "email": {
                "id": db_email.id,
                "sender": db_email.sender,
                "recipient": db_email.recipient,
                "subject": db_email.subject,
                "body": db_email.body,
                "received_at": db_email.received_at,
                "category": db_email.category,
                "is_reviewed": db_email.is_reviewed
            },
            "action": {
                "id": db_action.id,
                "type": db_action.type,
                "status": db_action.status,
                "payload": db_action.payload
            } if db_action else None,
            "classification_reason": reason
        }
    except Exception as e:
        logger.error(f"Failed to ingest email: {e}")
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Email ingestion failed: {str(e)}"
        )

@app.get("/api/emails")
async def get_emails(category: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    try:
        query = select(Email)
        if category:
            query = query.where(Email.category == category)
        query = query.order_by(desc(Email.received_at))
        
        result = await db.execute(query)
        emails = result.scalars().all()
        return emails
    except Exception as e:
        logger.error(f"Error fetching emails: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/emails/{email_id}/category")
async def update_email_category(email_id: str, request: CategoryUpdateRequest, db: AsyncSession = Depends(get_db)):
    try:
        # Check if email exists
        result = await db.execute(select(Email).where(Email.id == email_id))
        email = result.scalar_one_or_none()
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
            
        # Update category
        old_category = email.category
        email.category = request.category
        db.add(email)
        
        # If new category is Admin Busywork and no action exists, trigger classification extraction
        action_result = None
        if request.category == "Admin Busywork" and old_category != "Admin Busywork":
            # Check if action already exists
            act_res = await db.execute(select(Action).where(Action.email_id == email_id))
            existing_action = act_res.scalar_one_or_none()
            
            if not existing_action:
                # Trigger extraction using classifier
                classification = await classify_email(email.sender, email.subject, email.body)
                busywork_details = classification.get("busywork_details")
                proposed_email_draft = classification.get("proposed_email_draft", "")
                
                if busywork_details:
                    action_type = busywork_details.get("type", "Reply Draft")
                    payload = {**busywork_details, "proposed_email_draft": proposed_email_draft, "requested_by": email.sender}
                    
                    db_action = Action(
                        email_id=email.id,
                        type=action_type,
                        status="Pending",
                        payload=payload
                    )
                    db.add(db_action)
                    await db.flush()
                    action_result = {
                        "id": db_action.id,
                        "type": db_action.type,
                        "status": db_action.status,
                        "payload": db_action.payload
                    }
                    
        await db.commit()
        return {
            "message": f"Updated email category to {request.category}",
            "email_id": email_id,
            "category": request.category,
            "action": action_result
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update email category: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/emails/{email_id}/reviewed")
async def mark_email_reviewed(email_id: str, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(Email).where(Email.id == email_id))
        email = result.scalar_one_or_none()
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
        email.is_reviewed = True
        db.add(email)
        await db.commit()
        return {"message": "Email marked as reviewed", "email_id": email_id}
    except Exception as e:
        logger.error(f"Failed to mark email as reviewed: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/emails/{email_id}/actions")
async def get_email_actions(email_id: str, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(Action).where(Action.email_id == email_id))
        actions = result.scalars().all()
        return actions
    except Exception as e:
        logger.error(f"Error fetching actions for email {email_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/actions/{action_id}/approve")
async def approve_action(action_id: str, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(Action).where(Action.id == action_id))
        action = result.scalar_one_or_none()
        if not action:
            raise HTTPException(status_code=404, detail="Action proposal not found")
            
        if action.status == "Executed":
            return {"message": "Action has already been executed", "result": action.result}
            
        # Execute the automation engine
        exec_result = await execute_action(db, action)
        
        # Mark parent email as reviewed
        if action.email_id:
            email_res = await db.execute(select(Email).where(Email.id == action.email_id))
            email = email_res.scalar_one_or_none()
            if email:
                email.is_reviewed = True
                db.add(email)
                
        await db.commit()
        
        return {
            "message": "Action approved and executed successfully",
            "action_id": action.id,
            "status": action.status,
            "result": exec_result
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Action approval failed: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/actions/{action_id}/reject")
async def reject_action(action_id: str, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(Action).where(Action.id == action_id))
        action = result.scalar_one_or_none()
        if not action:
            raise HTTPException(status_code=404, detail="Action proposal not found")
            
        action.status = "Rejected"
        db.add(action)
        
        if action.email_id:
            email_res = await db.execute(select(Email).where(Email.id == action.email_id))
            email = email_res.scalar_one_or_none()
            if email:
                email.is_reviewed = True
                db.add(email)
                
        await db.commit()
        return {"message": "Action rejected successfully", "action_id": action_id}
    except Exception as e:
        logger.error(f"Failed to reject action: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Inventory / Procurement log routes
@app.get("/api/inventory")
async def get_inventory(db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(InventoryItem).order_by(desc(InventoryItem.created_at)))
        items = result.scalars().all()
        return items
    except Exception as e:
        logger.error(f"Failed to fetch inventory log: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/inventory")
async def create_inventory_item(request: InventoryCreateRequest, db: AsyncSession = Depends(get_db)):
    try:
        db_item = InventoryItem(
            name=request.name,
            vendor=request.vendor,
            catalog_number=request.catalog_number,
            quantity=request.quantity,
            price=request.price,
            status=request.status,
            requested_by="Manual Input"
        )
        db.add(db_item)
        await db.commit()
        return {"message": "Inventory item created", "item": db_item}
    except Exception as e:
        logger.error(f"Failed to create inventory item: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/inventory/{item_id}")
async def update_inventory_item(item_id: int, request: InventoryUpdateRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(InventoryItem).where(InventoryItem.id == item_id))
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
            
        item.status = request.status
        if request.status == "Ordered":
            item.ordered_at = datetime.utcnow()
            
        db.add(item)
        await db.commit()
        return {"message": "Inventory item updated", "item": item}
    except Exception as e:
        logger.error(f"Failed to update inventory item: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Wise advisor Chat
@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    try:
        formatted_messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
        response_text = await chat_with_smartin(formatted_messages)
        return {"response": response_text}
    except Exception as e:
        logger.error(f"Error in chat endpoint: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Protocol Routes
@app.get("/api/protocols")
async def get_protocols(db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(Protocol).order_by(Protocol.name))
        protocols = result.scalars().all()
        return protocols
    except Exception as e:
        logger.error(f"Failed to fetch protocols: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Lab Task Routes (PI Hub)
@app.get("/api/tasks")
async def get_tasks(db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(LabTask).order_by(LabTask.due_date))
        tasks = result.scalars().all()
        return tasks
    except Exception as e:
        logger.error(f"Failed to fetch tasks: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/tasks")
async def create_task(request: TaskCreateRequest, db: AsyncSession = Depends(get_db)):
    try:
        db_task = LabTask(
            title=request.title,
            project=request.project,
            assigned_to=request.assigned_to,
            due_date=request.due_date,
            status=request.status
        )
        db.add(db_task)
        await db.commit()
        return {"message": "Task created", "task": db_task}
    except Exception as e:
        logger.error(f"Failed to create task: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/tasks/{task_id}")
async def update_task(task_id: int, request: TaskUpdateRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(LabTask).where(LabTask.id == task_id))
        task = result.scalar_one_or_none()
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        task.status = request.status
        db.add(task)
        await db.commit()
        return {"message": "Task updated", "task": task}
    except Exception as e:
        logger.error(f"Failed to update task: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# Stockroom direct quantity update
@app.put("/api/inventory/{item_id}/quantity")
async def update_item_quantity(item_id: int, request: QuantityUpdateRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(select(InventoryItem).where(InventoryItem.id == item_id))
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail="Item not found")
        
        # Apply change, ensure quantity is not negative
        item.quantity = max(0, item.quantity + request.change)
        db.add(item)
        await db.commit()
        return {"message": "Quantity updated", "item": item}
    except Exception as e:
        logger.error(f"Failed to update item quantity: {e}")
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
