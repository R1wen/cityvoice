"""
Seed de démonstration CityVoice — 5 agents + 15 signalements (Lomé, Togo)
Usage: python -m app.seed  (depuis backend/)
"""
import asyncio
import os
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlparse, urlencode, parse_qs, urlunparse

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from dotenv import load_dotenv
load_dotenv(Path(__file__).parent.parent / ".env")

from geoalchemy2.functions import ST_MakePoint, ST_SetSRID
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.pool import NullPool

from app.models.database_models import (
    Agent, Signalement, HistoriqueStatut,
    CategorieEnum, StatutEnum, UrgenceEnum,
)


def _build_url(raw: str) -> tuple[str, dict]:
    if raw.startswith("postgresql://"):
        raw = raw.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif raw.startswith("postgres://"):
        raw = raw.replace("postgres://", "postgresql+asyncpg://", 1)
    parsed = urlparse(raw)
    params = parse_qs(parsed.query, keep_blank_values=True)
    needs_ssl = "sslmode" in params or "channel_binding" in params
    params.pop("sslmode", None)
    params.pop("channel_binding", None)
    clean = urlencode({k: v[0] for k, v in params.items()})
    url = urlunparse(parsed._replace(query=clean))
    return url, ({"ssl": True} if needs_ssl else {})


AGENTS = [
    {"nom": "Akosua Mensah",   "email": "agent1@cityvoice.tg", "arrondissement": 1, "service": "Direction de l'Eau et de l'Assainissement"},
    {"nom": "Koffi Atakpama",  "email": "agent2@cityvoice.tg", "arrondissement": 2, "service": "Direction des Infrastructures Routières"},
    {"nom": "Afi Sossou",      "email": "agent3@cityvoice.tg", "arrondissement": 3, "service": "Direction de l'Énergie et de l'Électricité"},
    {"nom": "Yao Dossou",      "email": "agent4@cityvoice.tg", "arrondissement": 4, "service": "Direction de la Gestion des Déchets"},
    {"nom": "Edem Koudjo",     "email": "agent5@cityvoice.tg", "arrondissement": 5, "service": "Direction de la Sécurité Urbaine"},
]

_now = datetime.now(timezone.utc)

def _days_ago(n: int) -> datetime:
    return _now - timedelta(days=n)


# (lat, lng, title, categorie, description, arrondissement, statut, urgence, service, days_ago)
SIGNALEMENTS = [
    (6.1421, 1.2301, "Dépotoir sauvage devant l'école de Bè Kpota", CategorieEnum.dechets,
     "Dépotoir sauvage devant l'école primaire de Bè, les ordures débordent depuis 3 jours",
     2, StatutEnum.soumis, UrgenceEnum.critique, "Direction de la Gestion des Déchets", 2),

    (6.1589, 1.2198, "Nid de poule dangereux à Tokoin Forever", CategorieEnum.route,
     "Nid de poule très profond sur la route de Tokoin, a déjà causé un accident de moto",
     3, StatutEnum.en_cours, UrgenceEnum.critique, "Direction des Infrastructures Routières", 5),

    (6.1702, 1.1987, "Poteau électrique penché à Adidogomé", CategorieEnum.electricite,
     "Poteau électrique penché dangereusement après les pluies de cette semaine",
     5, StatutEnum.soumis, UrgenceEnum.moyen, "Direction de l'Énergie et de l'Électricité", 3),

    (6.1634, 1.1876, "Fuite d'eau à Hédzranawoé", CategorieEnum.eau,
     "Fuite d'eau importante sur la conduite principale, la rue est inondée depuis hier matin",
     5, StatutEnum.en_cours, UrgenceEnum.critique, "Direction de l'Eau et de l'Assainissement", 1),

    (6.1298, 1.2089, "Éclairage public en panne à Kodjoviakopé", CategorieEnum.securite,
     "Éclairage public en panne depuis 2 semaines dans toute la rue, dangereux la nuit",
     2, StatutEnum.resolu, UrgenceEnum.moyen, "Direction de la Sécurité Urbaine", 14),

    (6.1356, 1.2445, "Caniveau bouché au marché d'Akodésséwa", CategorieEnum.route,
     "Caniveau bouché causant des inondations à chaque pluie devant le marché",
     2, StatutEnum.soumis, UrgenceEnum.moyen, "Direction des Infrastructures Routières", 4),

    (6.1412, 1.2167, "Bacs à ordures débordants à Nyékonakpoè", CategorieEnum.dechets,
     "Bacs à ordures débordants non vidés depuis plus d'une semaine",
     3, StatutEnum.en_cours, UrgenceEnum.moyen, "Direction de la Gestion des Déchets", 8),

    (6.1823, 1.2034, "Panne d'eau à Agoè Zongo", CategorieEnum.eau,
     "Pas d'eau courante dans tout le quartier depuis 4 jours",
     1, StatutEnum.soumis, UrgenceEnum.critique, "Direction de l'Eau et de l'Assainissement", 4),

    (6.1478, 1.2223, "Dos d'âne effondré à Agbalépédogan", CategorieEnum.route,
     "Dos d'âne complètement effondré, dangereux pour les véhicules",
     3, StatutEnum.resolu, UrgenceEnum.faible, "Direction des Infrastructures Routières", 20),

    (6.1389, 1.2312, "Câble électrique tombé à Légba", CategorieEnum.electricite,
     "Câble électrique tombé sur la voie publique après le vent de cette nuit",
     2, StatutEnum.en_cours, UrgenceEnum.critique, "Direction de l'Énergie et de l'Électricité", 1),

    (6.1501, 1.2134, "Décharge sauvage à Assiyéyé", CategorieEnum.dechets,
     "Décharge sauvage installée en permanence à l'entrée du quartier",
     3, StatutEnum.soumis, UrgenceEnum.moyen, "Direction de la Gestion des Déchets", 10),

    (6.1267, 1.2198, "Route défoncée à Adawlato", CategorieEnum.route,
     "Route complètement défoncée sur 200 mètres, impraticable en saison des pluies",
     2, StatutEnum.resolu, UrgenceEnum.moyen, "Direction des Infrastructures Routières", 25),

    (6.1712, 1.2089, "Carrefour dangereux à Djidjolé", CategorieEnum.securite,
     "Accident fréquent à ce carrefour, absence totale de signalisation routière",
     4, StatutEnum.en_cours, UrgenceEnum.moyen, "Direction de la Sécurité Urbaine", 7),

    (6.1445, 1.2378, "Eau marron à Bè Afrikoin", CategorieEnum.eau,
     "Eau du robinet de couleur marron depuis une semaine, inutilisable",
     2, StatutEnum.soumis, UrgenceEnum.critique, "Direction de l'Eau et de l'Assainissement", 6),

    (6.1578, 1.1923, "Pont piéton dégradé à Togblékopé", CategorieEnum.autre,
     "Pont piéton très dégradé, planches cassées, risque de chute pour les enfants",
     5, StatutEnum.resolu, UrgenceEnum.faible, "Direction des Infrastructures Routières", 18),
]


async def seed() -> None:
    raw_url = os.getenv("DATABASE_URL", "postgresql+asyncpg://user:pass@localhost/cityvoice")
    url, connect_args = _build_url(raw_url)
    engine = create_async_engine(url, echo=False, poolclass=NullPool, connect_args=connect_args)
    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with factory() as session:
        print("Insertion des agents demo...")
        agents_objs = [Agent(**a) for a in AGENTS]
        session.add_all(agents_objs)
        await session.flush()
        agent_map = {a.arrondissement: a for a in agents_objs}

        print("Insertion des signalements demo...")
        for (lat, lng, title, cat, desc, arr, statut, urgence, service, days) in SIGNALEMENTS:
            s = Signalement(
                title=title,
                categorie=cat,
                description=desc,
                arrondissement=arr,
                statut=statut,
                urgence=urgence,
                service_assigne=service,
                localisation=ST_SetSRID(ST_MakePoint(lng, lat), 4326),
                adresse_approximative=f"Arrondissement {arr}, Lomé",
                created_at=_days_ago(days),
                updated_at=_days_ago(days),
            )
            session.add(s)
            await session.flush()

            if statut == StatutEnum.resolu:
                mid = _days_ago(days - 2)
                resolved = _days_ago(max(days - 5, 1))
                session.add(HistoriqueStatut(
                    signalement_id=s.id,
                    ancien_statut="soumis",
                    nouveau_statut="en_cours",
                    commentaire="Équipe envoyée sur place.",
                    agent_id=str(agent_map.get(arr, agents_objs[0]).id),
                    created_at=mid,
                ))
                session.add(HistoriqueStatut(
                    signalement_id=s.id,
                    ancien_statut="en_cours",
                    nouveau_statut="resolu",
                    commentaire="Problème résolu, travaux terminés.",
                    agent_id=str(agent_map.get(arr, agents_objs[0]).id),
                    created_at=resolved,
                ))
                s.resolu_at = resolved
                s.updated_at = resolved

        await session.commit()
        print(f"  {len(agents_objs)} agents insérés.")
        print(f"  {len(SIGNALEMENTS)} signalements insérés.")
        print("Seed démo terminé avec succès.")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
