import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr
from geoalchemy2.functions import ST_MakePoint, ST_SetSRID
from app.database import get_db
from app.models.database_models import Signalement, StatutEnum, CategorieEnum, UrgenceEnum


class SignalementCreate(BaseModel):
    title: str
    categorie: CategorieEnum
    sous_categorie: Optional[str] = None
    description: str
    photo_url: Optional[str] = None
    latitude: float
    longitude: float
    adresse_approximative: Optional[str] = None
    arrondissement: int
    urgence: Optional[UrgenceEnum] = None
    email_citoyen: Optional[str] = None


class SignalementResponse(BaseModel):
    id: uuid.UUID
    numero_ticket: Optional[str]
    title: str
    categorie: str
    sous_categorie: Optional[str]
    description: str
    photo_url: Optional[str]
    adresse_approximative: Optional[str]
    arrondissement: int
    statut: str
    urgence: Optional[str]
    score_ia: Optional[float]
    categorie_ia: Optional[str]
    service_assigne: Optional[str]
    email_citoyen: Optional[str]
    nombre_votes: int
    est_doublon: bool
    ticket_parent_id: Optional[uuid.UUID]
    created_at: datetime
    updated_at: datetime
    resolu_at: Optional[datetime]
    photo_resolution_url: Optional[str]
    commentaire_resolution: Optional[str]

    model_config = {"from_attributes": True}


router = APIRouter()


@router.get("/", response_model=list[SignalementResponse], summary="Lister les signalements")
async def list_signalements(
    statut: Optional[str] = None,
    categorie: Optional[str] = None,
    arrondissement: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Signalement).order_by(Signalement.created_at.desc())
    if statut:
        stmt = stmt.where(Signalement.statut == statut)
    if categorie:
        stmt = stmt.where(Signalement.categorie == categorie)
    if arrondissement:
        stmt = stmt.where(Signalement.arrondissement == arrondissement)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post(
    "/",
    response_model=SignalementResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer un signalement",
)
async def create_signalement(payload: SignalementCreate, db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude={"latitude", "longitude"})
    signalement = Signalement(
        **data,
        localisation=ST_SetSRID(ST_MakePoint(payload.longitude, payload.latitude), 4326),
    )
    db.add(signalement)
    await db.commit()
    await db.refresh(signalement)
    return signalement


@router.get("/{signalement_id}", response_model=SignalementResponse, summary="Détail signalement")
async def get_signalement(signalement_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Signalement).where(Signalement.id == signalement_id))
    signalement = result.scalar_one_or_none()
    if not signalement:
        raise HTTPException(status_code=404, detail="Signalement non trouvé")
    return signalement


@router.patch(
    "/{signalement_id}/statut",
    response_model=SignalementResponse,
    summary="Mettre à jour le statut",
)
async def update_statut(
    signalement_id: uuid.UUID,
    new_statut: StatutEnum,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Signalement).where(Signalement.id == signalement_id))
    signalement = result.scalar_one_or_none()
    if not signalement:
        raise HTTPException(status_code=404, detail="Signalement non trouvé")
    signalement.statut = new_statut
    if new_statut == StatutEnum.resolu:
        signalement.resolu_at = datetime.utcnow()
    await db.commit()
    await db.refresh(signalement)
    return signalement
