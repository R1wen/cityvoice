import base64
import logging

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.services.ia_service import (
    analyser_signalement,
    calculer_score_urgence_composite,
    detecter_doublons,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/analyser",
    summary="Analyser un signalement avec l'IA",
    status_code=status.HTTP_200_OK,
)
async def analyser_signalement_endpoint(
    photo: UploadFile = File(..., description="Photo du problème (JPEG/PNG)"),
    description: str = Form(..., description="Description textuelle du problème"),
    categorie: str = Form(..., description="Catégorie choisie par le citoyen"),
    latitude: float = Form(...),
    longitude: float = Form(...),
    db: AsyncSession = Depends(get_db),
):
    photo_bytes = await photo.read()
    if not photo_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La photo est vide ou corrompue.",
        )

    photo_base64 = base64.b64encode(photo_bytes).decode("utf-8")
    mime_type = photo.content_type or "image/jpeg"

    analyse = await analyser_signalement(photo_base64, description, categorie, mime_type)

    if analyse.get("statut") == "erreur":
        return {
            "statut": "erreur_ia",
            "message": analyse.get("message"),
            "analyse": None,
            "doublon": None,
            "urgence_finale": "faible",
        }

    doublon = await detecter_doublons(latitude, longitude, categorie, db)

    urgence_finale = calculer_score_urgence_composite(
        score_ia=analyse.get("score_confiance", 0.5),
        urgence_ia=analyse.get("urgence", "faible"),
        nombre_votes=0,
        est_doublon=doublon.get("est_doublon", False),
    )

    return {
        "statut": "succes",
        "analyse": analyse,
        "doublon": doublon,
        "urgence_finale": urgence_finale,
    }
