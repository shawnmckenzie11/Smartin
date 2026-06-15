from fastapi import Header, HTTPException
from typing import Optional
from db.database import get_db

async def verify_api_key(authorization: Optional[str] = Header(None)) -> str:
    """
    Validates Bearer token. Returns lab_id for use in DB queries.
    Tokens are stored hashed in the api_keys table.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")
        
    token = authorization.removeprefix("Bearer ").strip()
    
    async with get_db() as db:
        row = await db.execute(
            "SELECT lab_id FROM api_keys WHERE token_hash = ? AND active = 1",
            (hash_token(token),)
        )
        result = await row.fetchone()
        
    if not result:
        raise HTTPException(status_code=401, detail="Invalid or expired API key")
        
    return result["lab_id"]

def hash_token(token: str) -> str:
    import hashlib
    return hashlib.sha256(token.encode()).hexdigest()
