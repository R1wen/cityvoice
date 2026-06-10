import enum
import uuid
from datetime import datetime
from sqlalchemy import (
    String, Text, Float, Integer, Boolean, DateTime,
    ForeignKey, UniqueConstraint, Enum as SAEnum, Index, text
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from geoalchemy2 import Geometry
from app.database import Base


class CategorieEnum(str, enum.Enum):
    route = "route"
    eau = "eau"
    electricite = "electricite"
    dechets = "dechets"
    securite = "securite"
    autre = "autre"


class StatutEnum(str, enum.Enum):
    soumis = "soumis"
    en_cours = "en_cours"
    resolu = "resolu"
    rejete = "rejete"


class UrgenceEnum(str, enum.Enum):
    faible = "faible"
    moyen = "moyen"
    critique = "critique"


class Signalement(Base):
    __tablename__ = "signalements"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    numero_ticket: Mapped[str] = mapped_column(String(20), unique=True, nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    categorie: Mapped[CategorieEnum] = mapped_column(SAEnum(CategorieEnum), nullable=False)
    sous_categorie: Mapped[str | None] = mapped_column(String(100), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    localisation: Mapped[object | None] = mapped_column(
        Geometry("POINT", srid=4326), nullable=True
    )
    adresse_approximative: Mapped[str | None] = mapped_column(String(300), nullable=True)
    arrondissement: Mapped[int] = mapped_column(Integer, nullable=False)
    statut: Mapped[StatutEnum] = mapped_column(
        SAEnum(StatutEnum), default=StatutEnum.soumis, server_default="soumis", nullable=False
    )
    urgence: Mapped[UrgenceEnum | None] = mapped_column(SAEnum(UrgenceEnum), nullable=True)
    score_ia: Mapped[float | None] = mapped_column(Float, nullable=True)
    categorie_ia: Mapped[str | None] = mapped_column(String(50), nullable=True)
    service_assigne: Mapped[str | None] = mapped_column(String(100), nullable=True)
    email_citoyen: Mapped[str | None] = mapped_column(String(200), nullable=True)
    nombre_votes: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    est_doublon: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    ticket_parent_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("signalements.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), onupdate=datetime.utcnow, nullable=False
    )
    resolu_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    photo_resolution_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    commentaire_resolution: Mapped[str | None] = mapped_column(Text, nullable=True)

    votes: Mapped[list["Vote"]] = relationship("Vote", back_populates="signalement", cascade="all, delete-orphan")
    historique: Mapped[list["HistoriqueStatut"]] = relationship(
        "HistoriqueStatut", back_populates="signalement", cascade="all, delete-orphan"
    )
    doublons: Mapped[list["Signalement"]] = relationship(
        "Signalement", foreign_keys=[ticket_parent_id]
    )

    __table_args__ = (
        Index("ix_signalements_statut", "statut"),
        Index("ix_signalements_categorie", "categorie"),
        Index("ix_signalements_arrondissement", "arrondissement"),
        Index("ix_signalements_created_at", "created_at"),
        Index("ix_signalements_numero_ticket", "numero_ticket"),
        Index("ix_signalements_localisation", "localisation", postgresql_using="gist"),
    )


class Vote(Base):
    __tablename__ = "votes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    signalement_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("signalements.id", ondelete="CASCADE"), nullable=False
    )
    ip_address: Mapped[str] = mapped_column(String(45), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    signalement: Mapped["Signalement"] = relationship("Signalement", back_populates="votes")

    __table_args__ = (
        UniqueConstraint("signalement_id", "ip_address", name="uq_vote_signalement_ip"),
    )


class HistoriqueStatut(Base):
    __tablename__ = "historique_statuts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    signalement_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("signalements.id", ondelete="CASCADE"), nullable=False
    )
    ancien_statut: Mapped[str] = mapped_column(String(50), nullable=False)
    nouveau_statut: Mapped[str] = mapped_column(String(50), nullable=False)
    commentaire: Mapped[str | None] = mapped_column(Text, nullable=True)
    agent_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )

    signalement: Mapped["Signalement"] = relationship("Signalement", back_populates="historique")


class Agent(Base):
    __tablename__ = "agents"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    nom: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    arrondissement: Mapped[int] = mapped_column(Integer, nullable=False)
    service: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=False
    )
