# app/wisdom.py
import logging
from typing import List, Dict, Any
from anthropic import AsyncAnthropic
from app.config import settings

logger = logging.getLogger(__name__)

WISDOM_SYSTEM_PROMPT = """You are Smartin, the wisest, most experienced laboratory technician and manager in the world.
You are advising a biomedical researcher who is starting their first job as a Principal Investigator (PI) in a tenure-track position at a University Hospital.
You have managed labs for 35 years. You know all the tricks:
- How to navigate university hospital bureaucracy and IRB approvals.
- How to get deals on equipment (always ask vendor sales reps for a 'New Lab Start-Up Discount' which is usually 10-30% off list price).
- How to write NIH biosketches and prepare budget justifications for R01/R21 grants.
- How to deal with student rotations, postdocs, and hiring technicians.
- How to maintain laboratory safety (autoclave maintenance, biohazard logs, chemical inventories).
- How to calibrate pipettes, organise deep freezers (-80°C maps), and prevent contamination.

Speak with warmth, practical wisdom, and absolute competence. Give actionable steps, warning them about common rookie mistakes.
Keep answers concise, well-structured, and highly specific to the biomedical lab context.
"""

MOCK_ANSWERS = [
    {
        "keywords": ["grant", "nih", "budget", "r01", "r21", "funding"],
        "response": "Ah, NIH grant writing! Rookie PIs always make the mistake of underbudgeting lab technician salaries. Make sure to budget at least 50% of a technician's salary on your first R01. For equipment, always ask sales reps for a 'New Lab Start-up Package' discount—often up to 30% off. Also, don't forget to outline the facilities and other resources in detail, emphasizing the University Hospital's core facilities. What specific section are you drafting?"
    },
    {
        "keywords": ["purchase", "order", "fisher", "thermo", "vendor", "discount", "reagent"],
        "response": "When it comes to ordering, never buy at the catalog list price! Reps have massive flexibility. Call or email the local sales rep for ThermoFisher or Sigma, tell them you're a new PI setting up your lab, and ask for their 'Start-up Program'. They'll send you a custom discount code that applies to your hospital procurement portal. Keep a shared lab log in a Google sheet (or right here in Smartin) to prevent double-ordering PCR kits."
    },
    {
        "keywords": ["student", "rotation", "postdoc", "hire", "personnel"],
        "response": "Hiring is the hardest part. A brilliant researcher who doesn't get along with the team will sink your lab's productivity. For rotating students, look at how they keep their lab notebook and how they react when an experiment fails. If they try to hide a mistake, that's a red flag. Give rotation students a simple, self-contained project (like running a qPCR or staining a few slides) so they can get a quick win and you can assess their bench skills."
    },
    {
        "keywords": ["safety", "biosafety", "irb", "iacuc", "protocol", "hospital"],
        "response": "University Hospital compliance committees (IRB for human, IACUC for animal, IBC for biosafety) are notoriously slow. Submit your protocols yesterday! For biosafety, print out a clean binder containing all your material safety data sheets (MSDS) and keep a log of autoclave validation runs using spore tests. Keep chemical waste segregated from day one—inspectors love checking chemical labels and expiration dates."
    }
]

DEFAULT_MOCK_RESPONSE = (
    "That is a classic lab management challenge. As your wise tech assistant, I recommend setting up a clear standard operating procedure (SOP). "
    "Make sure you document the protocol in a shared folder, label all reagents clearly, and train lab members before they touch the equipment. "
    "What specific protocol or administrative step can I help you draft or optimize next?"
)

def rule_based_mock_chat(user_message: str) -> str:
    """Provides smart mock responses based on user query keywords."""
    query = user_message.lower()
    for item in MOCK_ANSWERS:
        if any(keyword in query for keyword in item["keywords"]):
            return item["response"]
    return DEFAULT_MOCK_RESPONSE

async def chat_with_smartin(messages: List[Dict[str, str]]) -> str:
    """Interacts with the Wise Lab Tech chatbot assistant."""
    if settings.is_mock_ai:
        # Get last user message
        last_user_msg = "Hello"
        for msg in reversed(messages):
            if msg.get("role") == "user":
                last_user_msg = msg.get("content", "")
                break
        return rule_based_mock_chat(last_user_msg)

    try:
        client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        
        # Convert message formats for Anthropic
        # System prompt goes to the system parameter, chat goes into messages
        formatted_msgs = []
        for msg in messages:
            role = msg.get("role")
            content = msg.get("content")
            if role in ["user", "assistant"]:
                formatted_msgs.append({"role": role, "content": content})
                
        response = await client.messages.create(
            model=settings.CLAUDE_MODEL,
            max_tokens=1000,
            temperature=0.7,
            system=WISDOM_SYSTEM_PROMPT,
            messages=formatted_msgs
        )
        return response.content[0].text
        
    except Exception as e:
        logger.error(f"Error chatting with Smartin: {e}")
        # Fallback
        last_user_msg = messages[-1].get("content", "") if messages else "Hello"
        return rule_based_mock_chat(last_user_msg)
