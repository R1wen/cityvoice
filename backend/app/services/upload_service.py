import base64
import logging
import os

import httpx
from fastapi import HTTPException

logger = logging.getLogger(__name__)

_IMGBB_API_URL = "https://api.imgbb.com/1/upload"


async def upload_photo(file_bytes: bytes, filename: str, content_type: str) -> str:
    """Upload une photo vers imgbb, retourne l'URL publique."""
    api_key = os.getenv("IMGBB_API_KEY", "")
    if not api_key:
        raise HTTPException(status_code=500, detail="IMGBB_API_KEY non configuré")

    b64 = base64.b64encode(file_bytes).decode()

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            _IMGBB_API_URL,
            params={"key": api_key},
            data={"image": b64, "name": filename},
        )

    if resp.status_code != 200:
        logger.error("imgbb upload failed: %s", resp.text)
        raise HTTPException(
            status_code=500,
            detail=f"Échec upload photo: {resp.status_code}",
        )

    data = resp.json()
    url = data.get("data", {}).get("url")
    if not url:
        logger.error("imgbb response missing url: %s", resp.text)
        raise HTTPException(status_code=500, detail="Réponse imgbb invalide")

    return url
