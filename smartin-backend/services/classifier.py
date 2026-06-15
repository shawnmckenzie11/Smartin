import os
import json
import logging
from anthropic import AsyncAnthropic
from models.email_payload import EmailPayload

logger = logging.getLogger(__name__)

CLASSIFICATION_PROMPT = """You are Smartin, an expert AI lab technician assistant with 35 years of experience.
You have deep knowledge of: reagent ordering, NIH grant rules, IACUC/IRB ethics.

Analyze the following email from a biomedical research lab context and return a JSON response matching the schema below:
{
  "classification": "reagent_order_request", 
  "summary": "1-2 sentence plain English summary of what this email is about",
  "actions": [
    {
      "type": "check_inventory",
      "label": "Check Inventory for Duplicates",
      "payload": { "catalog_numbers": ["140675"] },
      "status": "pending"
    }
  ],
  "warnings": ["any warnings — e.g. duplicate order risk, missing ethics info, safety concerns"],
  "draft_reply": "optional: a draft reply email if one is warranted"
}

The classification value MUST be one of: "reagent_order_request", "ethics_amendment", "equipment_scheduling", "vendor_negotiation", or "general_inquiry".
The action status MUST be one of: "pending", "complete", "requires_review".

For reagent_order_request: extract catalog_numbers (list of strings), vendor names, quantities, product names.
For ethics_amendment: identify what is changing (new personnel, new compound, new procedure).
For equipment_scheduling: extract requested dates, equipment name, duration, protocol name.
For vendor_negotiation: identify vendor, product, draft a professional negotiation reply.

Return ONLY valid JSON. No markdown, no preamble.

EMAIL:
Subject: {subject}
From: {sender_name} <{sender_address}>
Date: {received_at}

{body_text}
"""

def rule_based_mock_classification(email: EmailPayload) -> dict:
    text = f"{email.subject} {email.body_text}".lower()
    
    # Defaults
    classification = "general_inquiry"
    summary = f"General email query from {email.sender.name}."
    actions = []
    warnings = []
    draft_reply = f"Hi {email.sender.name},\n\nThank you for reaching out. We will review your request soon.\n\nBest,\nSmartin"

    if "order" in text or "catalog" in text or "purchase" in text or "plates" in text:
        classification = "reagent_order_request"
        summary = f"Reagent ordering request from {email.sender.name}."
        
        # Simple catalog extractor
        import re
        cat_match = re.search(r"cat(?:alog)?\s*#?\s*([a-zA-Z0-9\-]+)", text)
        cat_num = cat_match.group(1) if cat_match else "140675"
        
        actions = [{
            "type": "check_inventory",
            "label": f"Check Inventory for Catalog #{cat_num}",
            "payload": {"catalog_numbers": [cat_num]},
            "status": "pending"
        }]
        draft_reply = f"Hi,\n\nI have received your order request. I am cross-referencing catalog #{cat_num} with our stock room log and will notify Dr. McKenzie for approval.\n\nBest,\nSmartin"
        
    elif "schedule" in text or "slot" in text or "calendar" in text or "exposure" in text:
        classification = "equipment_scheduling"
        summary = f"Equipment scheduling request from {email.sender.name}."
        actions = [{
            "type": "schedule_equipment",
            "label": "Schedule Lab Exposure Chamber",
            "payload": {"equipment_name": "Smoke Chamber", "duration_minutes": 30},
            "status": "pending"
        }]
        draft_reply = f"Hi {email.sender.name},\n\nI can coordinate the slot for you. Let me check the autoclave and chamber logs.\n\nBest,\nSmartin"
        
    elif "ethics" in text or "irb" in text or "iacuc" in text or "protocol" in text:
        classification = "ethics_amendment"
        summary = f"Ethical protocol compliance query from {email.sender.name}."
        actions = [{
            "type": "draft_ethics_amendment",
            "label": "Pre-fill IRB Protocol Amendment",
            "payload": {"protocol_type": "rodent_inhalation"},
            "status": "pending"
        }]
        
    return {
        "classification": classification,
        "summary": summary,
        "actions": actions,
        "warnings": warnings,
        "draft_reply": draft_reply
    }

async def classify_email(email: EmailPayload) -> dict:
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key:
        logger.info("Using rule-based fallback classifier (no ANTHROPIC_API_KEY configured).")
        return rule_based_mock_classification(email)
        
    try:
        client = AsyncAnthropic(api_key=api_key)
        prompt = CLASSIFICATION_PROMPT.format(
            subject=email.subject,
            sender_name=email.sender.name,
            sender_address=email.sender.address,
            received_at=email.received_at,
            body_text=email.body_text[:4000],  # token guard
        )
        
        # MUST use "claude-sonnet-4-6" model string only as per IT security constraint
        message = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1500,
            messages=[{"role": "user", "content": prompt}]
        )
        
        raw = message.content[0].text.strip()
        
        # Strip accidental markdown fences
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()
        
        return json.loads(raw)
        
    except Exception as e:
        logger.error(f"Failed to classify with Claude: {e}. Falling back to rules.")
        return rule_based_mock_classification(email)
