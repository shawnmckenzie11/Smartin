from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict

class SenderModel(BaseModel):
    name: str
    address: str

class EmailPayload(BaseModel):
    subject: str
    sender: SenderModel
    recipients: List[str]
    cc: List[str] = []
    body_text: str
    body_html: str = ""
    received_at: str
    attachment_names: List[str] = []
    message_id: str

class IngestRequest(BaseModel):
    email: EmailPayload
    lab_context: Dict[str, str] = {}
    source: str  # "outlook_addin" | "gmail_addon"
    version: str
