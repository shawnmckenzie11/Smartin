from fastapi import APIRouter, Depends, HTTPException
from models.email_payload import IngestRequest
from models.smartin_response import SmartinResponse
from services.classifier import classify_email
from services.inventory import check_for_duplicate_order
from auth.verify import verify_api_key

router = APIRouter()

@router.post("/v1/ingest/email", response_model=SmartinResponse)
async def ingest_email(
    body: IngestRequest,
    lab_id: str = Depends(verify_api_key)
):
    # Step 1: Classify and extract structured data
    classification_result = await classify_email(body.email)
    
    warnings = classification_result.get("warnings", [])
    actions = classification_result.get("actions", [])
    
    # Step 2: If reagent order — check smartin.db for duplicates
    if classification_result.get("classification") == "reagent_order_request":
        for action in actions:
            catalog_numbers = action.get("payload", {}).get("catalog_numbers", [])
            for cat_num in catalog_numbers:
                dup = await check_for_duplicate_order(lab_id, cat_num)
                if dup:
                    warnings.append(
                        f"⚠ Duplicate order risk: Catalog #{cat_num} was already "
                        f"ordered on {dup['ordered_date']} by {dup['ordered_by']} "
                        f"and is currently '{dup['status']}' in location {dup['location']}."
                    )
                    action["status"] = "requires_review"
                    
    return SmartinResponse(
        classification=classification_result.get("classification"),
        summary=classification_result.get("summary", ""),
        actions=actions,
        warnings=warnings,
        draft_reply=classification_result.get("draft_reply")
    )
