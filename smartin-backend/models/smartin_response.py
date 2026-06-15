from pydantic import BaseModel
from typing import Literal, Optional, List, Dict, Any

class SmartinAction(BaseModel):
    type: str
    label: str
    payload: Dict[str, Any]
    status: Literal["pending", "complete", "requires_review"]

class SmartinResponse(BaseModel):
    classification: str
    summary: str
    actions: List[SmartinAction]
    warnings: List[str]
    draft_reply: Optional[str] = None
