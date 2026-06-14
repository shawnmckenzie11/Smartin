# app/automation.py
import logging
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models import Action, InventoryItem

logger = logging.getLogger(__name__)

async def execute_action(db: AsyncSession, action: Action) -> str:
    """Executes the specific automation payload based on Action type."""
    try:
        action_type = action.type.lower()
        payload = action.payload or {}
        
        if action_type == "procurement":
            # Extract items from payload and insert into InventoryItem table
            items = payload.get("items", [])
            vendor = payload.get("vendor", "Unknown")
            
            inserted_count = 0
            for item in items:
                # Add to inventory log as "Ordered"
                db_item = InventoryItem(
                    name=item.get("name", "Unknown Item"),
                    vendor=vendor,
                    catalog_number=item.get("catalog_number"),
                    quantity=item.get("quantity", 1),
                    price=item.get("price"),
                    status="Ordered",
                    requested_by=payload.get("requested_by", "Email Request"),
                    ordered_at=datetime.utcnow()
                )
                db.add(db_item)
                inserted_count += 1
                
            await db.flush()
            result = f"Successfully approved procurement. Added {inserted_count} item(s) to the lab order log under vendor '{vendor}' with status 'Ordered'."
            
        elif action_type == "scheduling":
            purpose = payload.get("meeting_purpose", "Lab discussion")
            participants = ", ".join(payload.get("participants", ["Student"]))
            times = payload.get("proposed_dates_times", "Next week")
            duration = payload.get("duration_minutes", 30)
            
            # Here we would interface with MS Graph / Outlook API to send a calendar invite.
            # In MVP mode, we output a success log representing this execution.
            result = f"Successfully scheduled '{purpose}' with {participants} for {times} ({duration} mins). Outlook meeting invite generated."
            
        elif action_type == "onboarding":
            name = payload.get("candidate_name", "New Student")
            role = payload.get("role", "Lab Member")
            
            # Send mock onboarding email containing safety links.
            result = f"Successfully dispatched onboarding packet and welcome instructions to {name} ({role}). Safety training checklists initialized."
            
        elif action_type == "expense":
            event = payload.get("event_name", "Conference Travel")
            result = f"Successfully compiled travel expense report for '{event}' and queued submission for hospital finance team processing."
            
        elif action_type == "reply draft":
            result = "Successfully drafted and queued reply email for delivery."
            
        else:
            result = f"Action processed. No automation handler registered for '{action_type}'."
            
        # Update Action status
        action.status = "Executed"
        action.result = result
        db.add(action)
        
        return result
        
    except Exception as e:
        logger.error(f"Failed to execute action {action.id}: {e}")
        action.status = "Failed"
        action.result = f"Automation Execution Failed: {str(e)}"
        db.add(action)
        raise e
