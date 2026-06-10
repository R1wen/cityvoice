import base64
import logging
import os

import httpx
from fastapi import HTTPException

logger = logging.getLogger(__name__)

# UploadThing SDK v7+ utilise le token JWT comme Bearer
_UPLOADTHING_TOKEN = os.getenv("UPLOADTHING_TOKEN", "")

# Endpoint API UploadThing pour upload direct via URL de pre-signed
_UT_API_BASE = "https://api.uploadthing.com"


async def upload_photo(file_bytes: bytes, filename: str, content_type: str) -> str:
    """Upload une photo vers UploadThing, retourne l'URL publique."""
    if not _UPLOADTHING_TOKEN:
        raise HTTPException(status_code=500, detail="UPLOADTHING_TOKEN non configuré")

    # Étape 1 — demander une URL de pre-signed upload
    async with httpx.AsyncClient(timeout=30.0) as client:
        presign_resp = await client.post(
            f"{_UT_API_BASE}/v7/prepareUpload",
            headers={
                "x-uploadthing-api-key": _UPLOADTHING_TOKEN,
                "Content-Type": "application/json",
            },
            json={
                "files": [
                    {
                        "name": filename,
                        "size": len(file_bytes),
                        "type": content_type,
                    }
                ],
                "acl": "public-read",
            },
        )

        if presign_resp.status_code != 200:
            logger.error("UploadThing prepareUpload failed: %s", presign_resp.text)
            raise HTTPException(
                status_code=500,
                detail=f"Échec préparation upload photo: {presign_resp.status_code}",
            )

        presign_data = presign_resp.json()
        # Response format: [{ "url": "...", "fields": {...}, "fileUrl": "..." }]
        if not presign_data or not isinstance(presign_data, list):
            raise HTTPException(status_code=500, detail="Réponse UploadThing invalide")

        upload_info = presign_data[0]
        upload_url: str = upload_info.get("url", "")
        fields: dict = upload_info.get("fields", {})
        file_url: str = upload_info.get("fileUrl", "")

        if not upload_url:
            raise HTTPException(status_code=500, detail="URL upload manquante dans réponse UploadThing")

        # Étape 2 — upload multipart vers S3 pre-signed URL
        form_data = {k: (None, v) for k, v in fields.items()}
        form_data["file"] = (filename, file_bytes, content_type)

        s3_resp = await client.post(upload_url, files=form_data)

        if s3_resp.status_code not in (200, 204):
            logger.error("S3 upload failed: %s", s3_resp.text)
            raise HTTPException(
                status_code=500,
                detail=f"Échec upload vers storage: {s3_resp.status_code}",
            )

    return file_url
