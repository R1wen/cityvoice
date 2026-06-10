import logging
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pydantic import BaseModel
from sqlalchemy import case, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.database_models import (
    Agent,
    HistoriqueStatut,
    Signalement,
    StatutEnum,
    UrgenceEnum,
)
from app.services import email_service

logger = logging.getLogger(__name__)
router = APIRouter()

_JWT_SECRET = os.getenv("JWT_SECRET_KEY", "cityvoice-fallback-secret")
_JWT_ALGO = "HS256"
_JWT_EXPIRE_HOURS = 24

_bearer = HTTPBearer()

# Priorité urgence pour ORDER BY
_URGENCE_PRIORITY = case(
    (Signalement.urgence == UrgenceEnum.critique, 0),
    (Signalement.urgence == UrgenceEnum.moyen, 1),
    else_=2,
)


# ── Auth helpers ─────────────────────────────────────────────────────────────

def _create_token(agent: Agent) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=_JWT_EXPIRE_HOURS)
    payload = {
        "sub": str(agent.id),
        "email": agent.email,
        "arrondissement": agent.arrondissement,
        "exp": expire,
    }
    return jwt.encode(payload, _JWT_SECRET, algorithm=_JWT_ALGO)


async def get_current_agent(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: AsyncSession = Depends(get_db),
) -> Agent:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, _JWT_SECRET, algorithms=[_JWT_ALGO])
        agent_id: str = payload.get("sub")
        if not agent_id:
            raise JWTError("sub manquant")
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token invalide: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        )

    result = await db.execute(select(Agent).where(Agent.id == uuid.UUID(agent_id)))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=401, detail="Agent introuvable")
    return agent


# ── Schémas ──────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str  # ignoré pour MVP


class UpdateStatutRequest(BaseModel):
    statut: StatutEnum
    commentaire: Optional[str] = None


# ── POST /api/agents/login ────────────────────────────────────────────────────

@router.post("/agents/login")
async def login_agent(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Agent).where(Agent.email == body.email))
    agent = result.scalar_one_or_none()

    if not agent:
        raise HTTPException(status_code=401, detail="Email non reconnu")

    token = _create_token(agent)

    return {
        "access_token": token,
        "token_type": "bearer",
        "agent": {
            "id": str(agent.id),
            "nom": agent.nom,
            "email": agent.email,
            "arrondissement": agent.arrondissement,
            "service": agent.service,
        },
    }


# ── GET /api/agents/signalements ──────────────────────────────────────────────

@router.get("/agents/signalements")
async def liste_signalements_agent(
    current_agent: Agent = Depends(get_current_agent),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Signalement)
        .where(Signalement.arrondissement == current_agent.arrondissement)
        .order_by(_URGENCE_PRIORITY, Signalement.created_at.desc())
    )
    sigs = result.scalars().all()

    return [
        {
            "id": str(s.id),
            "numero_ticket": s.numero_ticket,
            "title": s.title,
            "categorie": s.categorie,
            "sous_categorie": s.sous_categorie,
            "description": s.description,
            "photo_url": s.photo_url,
            "adresse_approximative": s.adresse_approximative,
            "arrondissement": s.arrondissement,
            "statut": s.statut,
            "urgence": s.urgence,
            "score_ia": s.score_ia,
            "service_assigne": s.service_assigne,
            "nombre_votes": s.nombre_votes,
            "est_doublon": s.est_doublon,
            "created_at": s.created_at.isoformat() if s.created_at else None,
            "updated_at": s.updated_at.isoformat() if s.updated_at else None,
            "resolu_at": s.resolu_at.isoformat() if s.resolu_at else None,
        }
        for s in sigs
    ]


# ── PATCH /api/agents/signalements/{id}/statut ────────────────────────────────

@router.patch("/agents/signalements/{signalement_id}/statut")
async def update_statut(
    signalement_id: uuid.UUID,
    body: UpdateStatutRequest,
    current_agent: Agent = Depends(get_current_agent),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Signalement).where(Signalement.id == signalement_id)
    )
    sig = result.scalar_one_or_none()
    if not sig:
        raise HTTPException(status_code=404, detail="Signalement introuvable")

    # Enregistrer historique
    hist = HistoriqueStatut(
        signalement_id=sig.id,
        ancien_statut=sig.statut.value,
        nouveau_statut=body.statut.value,
        commentaire=body.commentaire,
        agent_id=str(current_agent.id),
    )
    db.add(hist)

    # Mettre à jour le signalement
    ancien_statut = sig.statut
    sig.statut = body.statut
    sig.updated_at = datetime.now(timezone.utc)

    if body.statut == StatutEnum.resolu:
        sig.resolu_at = datetime.now(timezone.utc)
        if body.commentaire:
            sig.commentaire_resolution = body.commentaire

    await db.commit()
    await db.refresh(sig)

    # Email citoyen si email disponible
    if sig.email_citoyen:
        await email_service.send_statut_update(
            sig.email_citoyen,
            sig.numero_ticket or str(sig.id),
            body.statut.value,
            body.commentaire,
        )

    return {
        "id": str(sig.id),
        "numero_ticket": sig.numero_ticket,
        "statut": sig.statut,
        "urgence": sig.urgence,
        "updated_at": sig.updated_at.isoformat() if sig.updated_at else None,
        "resolu_at": sig.resolu_at.isoformat() if sig.resolu_at else None,
        "message": f"Statut mis à jour: {ancien_statut.value} → {body.statut.value}",
    }
