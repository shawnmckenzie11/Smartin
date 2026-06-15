from db.database import get_db

async def check_for_duplicate_order(lab_id: str, catalog_number: str) -> dict:
    """
    Checks if the catalog number has already been ordered by this lab.
    Returns a dict with order details if a duplicate is found, otherwise None.
    """
    async with get_db() as db:
        row = await db.execute(
            "SELECT ordered_date, ordered_by, status, location FROM reagents "
            "WHERE lab_id = ? AND catalog_number = ? AND status IN ('ordered', 'received') "
            "ORDER BY created_at DESC LIMIT 1",
            (lab_id, catalog_number)
        )
        res = await row.fetchone()
        
        if res:
            return {
                "ordered_date": res["ordered_date"] or "unknown date",
                "ordered_by": res["ordered_by"] or "unknown requester",
                "status": res["status"] or "ordered",
                "location": res["location"] or "unspecified location"
            }
        return None
