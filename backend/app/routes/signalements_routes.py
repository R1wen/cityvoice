import base64
import logging
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from geoalchemy2.functions import ST_MakePoint, ST_SetSRID
from geoalchemy2.shape import to_shape
from pydantic import BaseModel
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.database_models import (
    CategorieEnum,
    HistoriqueStatut,
    Signalement,
    StatutEnum,
    UrgenceEnum,
    Vote,
)
from app.services import email_service, geo_service, upload_service
from app.services.ia_service import (
    analyser_signalement,
    calculer_score_urgence_composite,
    detecter_doublons,
)

logger = logging.getLogger(__name__)
router = APIRouter()


# ── Helpers ─────────────────────────────────────────────────────────────────

def _extract_coords(sig: Signalement) -> tuple[float | None, float | None]:
    """Extrait lat/lon depuis la colonne PostGIS localisation."""
    if sig.localisation is None:
        return None, None
    try:
        point = to_shape(sig.localisation)
        return point.y, point.x  # lat=y, lon=x
    except Exception:
        return None, None


def _sig_to_list_dict(sig: Signalement) -> dict:
    lat, lon = _extract_coords(sig)
    return {
        "id": str(sig.id),
        "numero_ticket": sig.numero_ticket,
        "categorie": sig.categorie,
        "statut": sig.statut,
        "urgence": sig.urgence,
        "adresse_approximative": sig.adresse_approximative,
        "arrondissement": sig.arrondissement,
        "latitude": lat,
        "longitude": lon,
        "nombre_votes": sig.nombre_votes,
        "created_at": sig.created_at.isoformat() if sig.created_at else None,
    }


# ── POST /api/signalements ───────────────────────────────────────────────────

@router.post("/signalements", status_code=status.HTTP_201_CREATED)
async def creer_signalement(
    photo: Optional[UploadFile] = File(None),
    categorie: str = Form(...),
    description: str = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    adresse_approximative: str = Form(""),
    email_citoyen: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
):
    # 1. Photo (optionnelle) — upload imgbb + analyse IA
    photo_bytes: Optional[bytes] = None
    photo_url: Optional[str] = None
    mime_type = "image/jpeg"

    if photo is not None:
        photo_bytes = await photo.read() or None
        if photo_bytes:
            mime_type = photo.content_type or "image/jpeg"
            filename = photo.filename or f"photo_{uuid.uuid4().hex}.jpg"
            photo_url = await upload_service.upload_photo(photo_bytes, filename, mime_type)

    # 2. Géocodage arrondissement
    arrondissement = await geo_service.get_arrondissement(latitude, longitude)

    # 3. Analyse IA
    if photo_bytes:
        photo_b64 = base64.b64encode(photo_bytes).decode()
        analyse = await analyser_signalement(photo_b64, description, categorie, mime_type)
    else:
        analyse = {"statut": "erreur"}

    ia_ok = analyse.get("statut") != "erreur"
    categorie_ia = analyse.get("categorie") if ia_ok else None
    score_ia = analyse.get("score_confiance") if ia_ok else None
    urgence_ia = analyse.get("urgence", "faible") if ia_ok else "faible"
    service_assigne = analyse.get("service_assigne") if ia_ok else None
    sous_categorie = analyse.get("sous_categorie") if ia_ok else None

    # 5. Détection doublons
    doublon_info = await detecter_doublons(latitude, longitude, categorie, db)
    est_doublon: bool = doublon_info.get("est_doublon", False)
    ticket_parent_id: Optional[str] = doublon_info.get("ticket_parent_id")

    # 6. Calcul urgence finale
    urgence_finale = calculer_score_urgence_composite(
        score_ia=score_ia or 0.5,
        urgence_ia=urgence_ia,
        nombre_votes=0,
        est_doublon=est_doublon,
    )

    # 7. Titre automatique depuis catégorie
    title = f"Signalement {categorie.capitalize()} — {adresse_approximative or 'Lomé'}"

    # 8. Insert en BDD
    try:
        cat_enum = CategorieEnum(categorie)
    except ValueError:
        cat_enum = CategorieEnum.autre

    new_sig = Signalement(
        title=title,
        categorie=cat_enum,
        sous_categorie=sous_categorie,
        description=description,
        photo_url=photo_url,
        localisation=ST_SetSRID(ST_MakePoint(longitude, latitude), 4326),
        adresse_approximative=adresse_approximative or None,
        arrondissement=arrondissement,
        statut=StatutEnum.soumis,
        urgence=UrgenceEnum(urgence_finale),
        score_ia=score_ia,
        categorie_ia=categorie_ia,
        service_assigne=service_assigne,
        email_citoyen=email_citoyen or None,
        nombre_votes=0,
        est_doublon=est_doublon,
        ticket_parent_id=uuid.UUID(ticket_parent_id) if ticket_parent_id else None,
    )
    db.add(new_sig)
    await db.flush()  # génère l'id + trigger ticket

    # Recharger pour obtenir numero_ticket généré par trigger BDD
    await db.refresh(new_sig)
    numero_ticket = new_sig.numero_ticket or f"CV-{new_sig.id}"

    await db.commit()

    # 9. Email confirmation
    if email_citoyen:
        await email_service.send_confirmation(
            email_citoyen, numero_ticket, categorie, urgence_finale
        )

    return {
        "numero_ticket": numero_ticket,
        "statut": StatutEnum.soumis,
        "urgence": urgence_finale,
        "categorie_detectee": categorie_ia or categorie,
        "message_confirmation": (
            f"Votre signalement a été enregistré sous le numéro {numero_ticket}. "
            + (f"Un email de confirmation a été envoyé à {email_citoyen}." if email_citoyen else "")
        ),
    }


# ── GET /api/signalements ────────────────────────────────────────────────────

@router.get("/signalements")
async def lister_signalements(
    categorie: Optional[str] = None,
    statut: Optional[str] = None,
    urgence: Optional[str] = None,
    arrondissement: Optional[int] = None,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    q = select(Signalement)

    if categorie:
        try:
            q = q.where(Signalement.categorie == CategorieEnum(categorie))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Catégorie invalide: {categorie}")
    if statut:
        try:
            q = q.where(Signalement.statut == StatutEnum(statut))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Statut invalide: {statut}")
    if urgence:
        try:
            q = q.where(Signalement.urgence == UrgenceEnum(urgence))
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Urgence invalide: {urgence}")
    if arrondissement is not None:
        q = q.where(Signalement.arrondissement == arrondissement)

    q = q.order_by(Signalement.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(q)
    sigs = result.scalars().all()

    return [_sig_to_list_dict(s) for s in sigs]


# ── GET /api/signalements/{numero_ticket} ────────────────────────────────────

@router.get("/signalements/{numero_ticket}")
async def detail_signalement(numero_ticket: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Signalement).where(Signalement.numero_ticket == numero_ticket)
    )
    sig = result.scalar_one_or_none()
    if not sig:
        raise HTTPException(status_code=404, detail=f"Ticket {numero_ticket} introuvable")

    # Historique statuts
    hist_result = await db.execute(
        select(HistoriqueStatut)
        .where(HistoriqueStatut.signalement_id == sig.id)
        .order_by(HistoriqueStatut.created_at.asc())
    )
    historique = hist_result.scalars().all()

    lat, lon = _extract_coords(sig)

    return {
        "id": str(sig.id),
        "numero_ticket": sig.numero_ticket,
        "title": sig.title,
        "categorie": sig.categorie,
        "sous_categorie": sig.sous_categorie,
        "description": sig.description,
        "photo_url": sig.photo_url,
        "latitude": lat,
        "longitude": lon,
        "adresse_approximative": sig.adresse_approximative,
        "arrondissement": sig.arrondissement,
        "statut": sig.statut,
        "urgence": sig.urgence,
        "score_ia": sig.score_ia,
        "categorie_ia": sig.categorie_ia,
        "service_assigne": sig.service_assigne,
        "email_citoyen": sig.email_citoyen,
        "nombre_votes": sig.nombre_votes,
        "est_doublon": sig.est_doublon,
        "ticket_parent_id": str(sig.ticket_parent_id) if sig.ticket_parent_id else None,
        "created_at": sig.created_at.isoformat() if sig.created_at else None,
        "updated_at": sig.updated_at.isoformat() if sig.updated_at else None,
        "resolu_at": sig.resolu_at.isoformat() if sig.resolu_at else None,
        "photo_resolution_url": sig.photo_resolution_url,
        "commentaire_resolution": sig.commentaire_resolution,
        "historique": [
            {
                "ancien_statut": h.ancien_statut,
                "nouveau_statut": h.nouveau_statut,
                "commentaire": h.commentaire,
                "created_at": h.created_at.isoformat() if h.created_at else None,
            }
            for h in historique
        ],
    }


# ── POST /api/signalements/{numero_ticket}/vote ──────────────────────────────

@router.post("/signalements/{numero_ticket}/vote")
async def voter_signalement(
    numero_ticket: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Résoudre IP (proxy-aware)
    forwarded = request.headers.get("X-Forwarded-For")
    ip = (forwarded.split(",")[0].strip() if forwarded else None) or (
        request.client.host if request.client else "unknown"
    )

    # Récupérer signalement
    result = await db.execute(
        select(Signalement).where(Signalement.numero_ticket == numero_ticket)
    )
    sig = result.scalar_one_or_none()
    if not sig:
        raise HTTPException(status_code=404, detail=f"Ticket {numero_ticket} introuvable")

    # Vérifier doublon IP
    vote_exist = await db.execute(
        select(Vote).where(Vote.signalement_id == sig.id, Vote.ip_address == ip)
    )
    if vote_exist.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Vous avez déjà voté pour ce signalement")

    # Insérer vote
    new_vote = Vote(signalement_id=sig.id, ip_address=ip)
    db.add(new_vote)

    # Incrémenter compteur
    nouveau_nb_votes = sig.nombre_votes + 1
    sig.nombre_votes = nouveau_nb_votes

    # Recalculer urgence si seuil 10 votes atteint
    nouvelle_urgence = sig.urgence
    if nouveau_nb_votes >= 10:
        urgence_recalc = calculer_score_urgence_composite(
            score_ia=sig.score_ia or 0.5,
            urgence_ia=sig.urgence.value if sig.urgence else "faible",
            nombre_votes=nouveau_nb_votes,
            est_doublon=sig.est_doublon,
        )
        nouvelle_urgence = UrgenceEnum(urgence_recalc)
        sig.urgence = nouvelle_urgence

    await db.commit()

    return {"nombre_votes": nouveau_nb_votes, "urgence": nouvelle_urgence}


# ── GET /api/stats/publiques ─────────────────────────────────────────────────

@router.get("/stats/publiques")
async def stats_publiques(db: AsyncSession = Depends(get_db)):
    # Totaux
    total_result = await db.execute(select(func.count()).select_from(Signalement))
    total = total_result.scalar() or 0

    resolu_result = await db.execute(
        select(func.count()).select_from(Signalement).where(
            Signalement.statut == StatutEnum.resolu
        )
    )
    total_resolus = resolu_result.scalar() or 0
    taux_resolution = round((total_resolus / total * 100), 1) if total > 0 else 0.0

    # Distribution par catégorie
    cat_result = await db.execute(
        select(Signalement.categorie, func.count().label("count"))
        .group_by(Signalement.categorie)
    )
    distribution_categorie = {
        (row.categorie.value if hasattr(row.categorie, "value") else str(row.categorie)): row.count for row in cat_result
    }

    # Distribution par arrondissement
    arr_result = await db.execute(
        select(Signalement.arrondissement, func.count().label("count"))
        .group_by(Signalement.arrondissement)
        .order_by(Signalement.arrondissement)
    )
    distribution_arrondissement = {
        f"arrondissement_{row.arrondissement}": row.count for row in arr_result
    }

    # Temps moyen résolution (en heures)
    tps_result = await db.execute(
        select(
            func.avg(
                func.extract("epoch", Signalement.resolu_at - Signalement.created_at) / 3600
            )
        ).where(Signalement.resolu_at.isnot(None))
    )
    temps_moyen_h = tps_result.scalar()
    temps_moyen_resolution_heures = round(float(temps_moyen_h), 1) if temps_moyen_h else None

    # Distribution par statut
    statut_result = await db.execute(
        select(Signalement.statut, func.count().label("count"))
        .group_by(Signalement.statut)
    )
    par_statut = {
        (row.statut.value if hasattr(row.statut, "value") else str(row.statut)): row.count for row in statut_result
    }

    return {
        "total_signalements": total,
        "total_resolus": total_resolus,
        "taux_resolution": taux_resolution,
        "distribution_categorie": distribution_categorie,
        "distribution_arrondissement": distribution_arrondissement,
        "temps_moyen_resolution_heures": temps_moyen_resolution_heures,
        "par_statut": par_statut,
    }
