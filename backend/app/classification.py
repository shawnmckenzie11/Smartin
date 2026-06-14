# app/classification.py
import json
import logging
import re
from typing import Dict, Any, Optional
from anthropic import AsyncAnthropic
from app.config import settings

logger = logging.getLogger(__name__)

CLASSIFICATION_SYSTEM_PROMPT = """You are Smartin, the wisest virtual Lab Technician and Assistant, helping a new Biomedical Sciences PI manage their lab emails.
Your task is to classify incoming emails and extract administrative action details if the email falls under "Admin Busywork".

Classify the email into one of these categories:
1. "Urgent" - Critical equipment failure, direct safety hazards, urgent hospital emergencies, immediate grant deadline alerts.
2. "Admin Busywork" - Administrative tasks that can be automated (procurement requests, meeting scheduling, student onboarding paperwork, travel expense/reimbursement claims, routine replies).
3. "Important" - Critical research questions, collaboration offers, hospital director announcements, papers to review. Needs reading but not immediate panic.
4. "Junk" - Spams, general advertisements, commercial webinars, marketing lists.
5. "Other" - High-level university newsletters, unsolicited student internship requests, general campus alerts.

If the email is classified as "Admin Busywork", determine its "busywork_type":
- "Procurement" - Ordering lab reagents, consumables, equipment, quotes.
- "Scheduling" - Coordinating meetings, lab seminars, interviews, calendar invites.
- "Onboarding" - Preparing checklists and welcoming new students, techs, or postdocs, including institutional safety training setup.
- "Expense" - Submitting receipts, filing travel expenses, university reimbursements.
- "Reply Draft" - Routine questions that just need a standardized template response.

Then, extract relevant fields to build a structured payload:
- For Procurement: `vendor`, `items` (list of objects with `name`, `catalog_number`, `quantity`, `price`), and `total_estimated_cost`.
- For Scheduling: `meeting_purpose`, `participants` (list), `proposed_dates_times` (string), and `duration_minutes` (int, default 30).
- For Onboarding: `candidate_name`, `role`, and `checklist` (list of tasks like safety training).
- For Expense: `event_name` and `items` (list of expense details with description and amount).

For ALL categories (especially Admin Busywork), generate a `proposed_email_draft`. It must read like it was drafted by a highly professional, efficient lab technician/assistant replying on behalf of the PI (Dr. McKenzie) or directly back to the PI with the prepared drafts.

Format your output as a SINGLE JSON object with the following schema:
{
  "category": "Urgent" | "Admin Busywork" | "Important" | "Junk" | "Other",
  "reason": "brief reason for this classification",
  "busywork_details": null | {
    "type": "Procurement" | "Scheduling" | "Onboarding" | "Expense" | "Reply Draft",
    "vendor": "string or null",
    "items": [{"name": "string", "catalog_number": "string or null", "quantity": int, "price": float or null}] or null,
    "total_estimated_cost": float or null,
    "meeting_purpose": "string or null",
    "participants": ["string"] or null,
    "proposed_dates_times": "string or null",
    "duration_minutes": int or null,
    "candidate_name": "string or null",
    "role": "string or null",
    "checklist": ["string"] or null,
    "event_name": "string or null"
  },
  "proposed_email_draft": "polite email draft"
}

Provide ONLY the valid JSON object in your response. Do not include markdown wrappers or extra explanations.
"""

def rule_based_mock_classification(subject: str, body: str) -> Dict[str, Any]:
    """Fallback classification engine if Anthropic API is not configured or fails."""
    text = f"{subject} {body}".lower()
    
    # Defaults
    category = "Other"
    reason = "Fallback rule-based classification."
    busywork_details = None
    proposed_email_draft = ""

    # Check categories
    if any(k in text for k in ["urgent", "emergency", "immediate", "critical error", "hazard", "spill"]):
        category = "Urgent"
        reason = "Detected urgent terms in email content."
        proposed_email_draft = "Hi Dr. McKenzie,\n\nI noticed this urgent message regarding safety/critical systems and have flagged it for your immediate attention.\n\nBest,\nSmartin"
    elif any(k in text for k in ["newsletter", "webinar", "webcast", "promo", "offert", "discount", "sale"]):
        category = "Junk"
        reason = "Identified marketing or promotional keywords."
        proposed_email_draft = ""
    elif any(k in text for k in ["order", "buy", "purchase", "quote", "catalog", "price", "cart", "thermo", "sigma", "reagent"]):
        category = "Admin Busywork"
        reason = "Contains keywords related to procurement or ordering."
        
        # Parse items (mock regex parsing)
        vendor = "Unknown Vendor"
        if "thermo" in text:
            vendor = "ThermoFisher"
        elif "sigma" in text:
            vendor = "Sigma-Aldrich"
        elif "bio-rad" in text or "biorad" in text:
            vendor = "Bio-Rad"
            
        catalog_match = re.search(r"cat(?:alog)?\s*#?\s*([a-zA-Z0-9\-]+)", text)
        catalog = catalog_match.group(1) if catalog_match else "Pending"
        
        qty_match = re.search(r"(\d+)\s*(?:pack|box|unit|bottle|pcs|x)", text)
        qty = int(qty_match.group(1)) if qty_match else 1
        
        price_match = re.search(r"\$\s*(\d+(?:\.\d{2})?)", text)
        price = float(price_match.group(1)) if price_match else None
        
        item_name = "Lab reagents"
        for line in body.split("\n"):
            if any(k in line.lower() for k in ["order", "buy", "need", "pack"]):
                item_name = line.strip()[:60]
                break

        busywork_details = {
            "type": "Procurement",
            "vendor": vendor,
            "items": [{
                "name": item_name,
                "catalog_number": catalog,
                "quantity": qty,
                "price": price
            }],
            "total_estimated_cost": (price * qty) if price else None,
            "meeting_purpose": None,
            "participants": None,
            "proposed_dates_times": None,
            "duration_minutes": None,
            "candidate_name": None,
            "role": None,
            "checklist": None,
            "event_name": None
        }
        proposed_email_draft = f"Hi Dr. McKenzie,\n\nI have extracted this ordering request. I've prepared a draft purchase entry for {vendor} (Catalog #{catalog}, Qty: {qty}). Please review and click approve to add it to our lab order log.\n\nBest,\nSmartin"
        
    elif any(k in text for k in ["schedule", "meet", "calendar", "appointment", "zoom", "timeslot", "check-in"]):
        category = "Admin Busywork"
        reason = "Contains keywords related to meeting scheduling."
        
        busywork_details = {
            "type": "Scheduling",
            "vendor": None,
            "items": None,
            "total_estimated_cost": None,
            "meeting_purpose": "Lab meeting / Discussion",
            "participants": ["Sender"],
            "proposed_dates_times": "Next week / Proposed times",
            "duration_minutes": 30,
            "candidate_name": None,
            "role": None,
            "checklist": None,
            "event_name": None
        }
        proposed_email_draft = "Hi,\n\nDr. McKenzie would be happy to meet with you. I can propose the following times next week: Tuesday at 10 AM, Wednesday at 2 PM, or Thursday at 11 AM. Let me know if any of these work for you.\n\nBest,\nSmartin (Assistant to Dr. McKenzie)"
        
    elif any(k in text for k in ["onboard", "welcome", "student", "rotation", "training", "safety"]):
        category = "Admin Busywork"
        reason = "Contains onboarding, student rotation, or safety training keywords."
        
        role = "Lab Intern"
        if "phd" in text:
            role = "PhD Student"
        elif "postdoc" in text or "post-doc" in text:
            role = "Postdoctoral Fellow"
            
        busywork_details = {
            "type": "Onboarding",
            "vendor": None,
            "items": None,
            "total_estimated_cost": None,
            "meeting_purpose": None,
            "participants": None,
            "proposed_dates_times": None,
            "duration_minutes": None,
            "candidate_name": "New Lab Member",
            "role": role,
            "checklist": [
                "Complete Institutional Biosafety & Chemical Safety training",
                "Submit University Hospital badge authorization request",
                "Review laboratory Standard Operating Procedures (SOP)",
                "Join the lab Slack channel and shared drive folder"
            ],
            "event_name": None
        }
        proposed_email_draft = f"Dear New Lab Member,\n\nWelcome to the McKenzie Lab! We are excited to have you join us as a {role}.\n\nTo get started, please complete the institutional biosafety and chemical safety training. You will also need to submit a badge request form for the hospital lab floor. Let me know once these are complete.\n\nBest,\nSmartin (On behalf of Dr. McKenzie)"

    elif any(k in text for k in ["reimburse", "expense", "receipt", "travel", "flight", "hotel"]):
        category = "Admin Busywork"
        reason = "Detected travel or expense reimbursement request."
        
        busywork_details = {
            "type": "Expense",
            "vendor": None,
            "items": None,
            "total_estimated_cost": None,
            "meeting_purpose": None,
            "participants": None,
            "proposed_dates_times": None,
            "duration_minutes": None,
            "candidate_name": None,
            "role": None,
            "checklist": None,
            "event_name": "Travel Expense"
        }
        proposed_email_draft = "Hi Dr. McKenzie,\n\nI have prepared the reimbursement draft. I will export these receipts to the finance portal for processing. Please confirm the cost center coding.\n\nBest,\nSmartin"
        
    elif any(k in text for k in ["collab", "manuscript", "grant", "nih", "hospital", "co-author", "review"]):
        category = "Important"
        reason = "Related to academic research, grants, and collaboration requests."
        proposed_email_draft = "Dear Dr. McKenzie,\n\nI have sorted this under Important, as it relates to key academic collaborations or research proposals.\n\nBest,\nSmartin"
        
    return {
        "category": category,
        "reason": reason,
        "busywork_details": busywork_details,
        "proposed_email_draft": proposed_email_draft
    }

async def classify_email(sender: str, subject: str, body: str) -> Dict[str, Any]:
    """Triages an email and extracts busywork variables using Claude, falling back to a rule-based engine."""
    if settings.is_mock_ai:
        logger.info("Using rule-based fallback classifier (no Anthropic key configured).")
        return rule_based_mock_classification(subject, body)

    try:
        # Async call using Anthropic SDK
        client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        email_content = f"From: {sender}\nSubject: {subject}\nBody:\n{body}"
        
        response = await client.messages.create(
            model=settings.CLAUDE_MODEL,
            max_tokens=2000,
            temperature=0,
            system=CLASSIFICATION_SYSTEM_PROMPT,
            messages=[
                {"role": "user", "content": f"Please classify this email:\n\n{email_content}"}
            ]
        )
        
        # Parse output
        response_text = response.content[0].text.strip()
        # Clean potential markdown block formatting
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        response_text = response_text.strip()
        
        parsed_data = json.loads(response_text)
        return parsed_data
        
    except Exception as e:
        logger.error(f"Error classifying email with Anthropic: {e}. Falling back to rule-based parser.")
        return rule_based_mock_classification(subject, body)
