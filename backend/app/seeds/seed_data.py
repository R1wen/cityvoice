"""
Seed data MVP CityVoice — 5 agents + 10 signalements de test (Lomé, Togo)
Usage: python -m app.seeds.seed_data
"""
from app.models.database_models import (
    Agent, Signalement, CategorieEnum, StatutEnum, UrgenceEnum
)
from geoalchemy2.functions import ST_MakePoint, ST_SetSRID
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.pool import NullPool
from dotenv import load_dotenv
import asyncio
import os
import sys
from pathlib import Path

# Allow running as: python -m app.seeds.seed_data from backend/
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

# Load .env before anything reads DATABASE_URL
load_dotenv(Path(__file__).parent.parent.parent / ".env")


DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql+asyncpg://user:pass@localhost/cityvoice")


AGENTS = [
    {
        "nom": "Koami Mensah",
        "email": "k.mensah@mairie-lome.tg",
        "arrondissement": 1,
        "service": "Direction de l'Eau et de l'Assainissement",
    },
    {
        "nom": "Akosua Tété",
        "email": "a.tete@mairie-lome.tg",
        "arrondissement": 2,
        "service": "Direction des Infrastructures Routières",
    },
    {
        "nom": "Yao Atikpo",
        "email": "y.atikpo@mairie-lome.tg",
        "arrondissement": 3,
        "service": "Direction de l'Énergie et de l'Électricité",
    },
    {
        "nom": "Afi Dossou",
        "email": "a.dossou@mairie-lome.tg",
        "arrondissement": 4,
        "service": "Direction de la Gestion des Déchets",
    },
    {
        "nom": "Kwame Koudjo",
        "email": "k.koudjo@mairie-lome.tg",
        "arrondissement": 5,
        "service": "Direction de la Sécurité Urbaine",
    },
]

# (latitude, longitude, title, categorie, description, arrondissement, statut, urgence, service_assigne)
SIGNALEMENTS = [
    (
        6.1319, 1.2169,
        "Nid-de-poule dangereux près du Marché de Lomé",
        CategorieEnum.route,
        "Grand nid-de-poule sur la route principale menant au marché central. Risque d'accident pour les motos-taxis.",
        3, StatutEnum.soumis, UrgenceEnum.critique,
        "Direction des Infrastructures Routières",
    ),
    (
        6.1375, 1.2136,
        "Fuite d'eau au Rond-point de la Paix",
        CategorieEnum.eau,
        "Une canalisation souterraine fuit depuis 3 jours. Flaque d'eau permanente sur la chaussée.",
        3, StatutEnum.en_cours, UrgenceEnum.moyen,
        "Direction de l'Eau et de l'Assainissement",
    ),
    (
        6.1183, 1.2258,
        "Lampadaires éteints à Bè Kpota",
        CategorieEnum.electricite,
        "Cinq lampadaires consécutifs hors service depuis deux semaines. Insécurité nocturne dans le quartier.",
        2, StatutEnum.en_cours, UrgenceEnum.moyen,
        "Direction de l'Énergie et de l'Électricité",
    ),
    (
        6.1856, 1.2042,
        "Dépôt sauvage d'ordures à Agoè Nyivé",
        CategorieEnum.dechets,
        "Un important dépôt d'ordures s'est formé à l'entrée du quartier. Odeurs nauséabondes et risque sanitaire.",
        1, StatutEnum.soumis, UrgenceEnum.critique,
        "Direction de la Gestion des Déchets",
    ),
    (
        6.1365, 1.2217,
        "Route dégradée sur le Boulevard du 13 Janvier",
        CategorieEnum.route,
        "La chaussée est fortement détériorée sur 200m. Ralentissement important de la circulation.",
        3, StatutEnum.resolu, UrgenceEnum.faible,
        "Direction des Infrastructures Routières",
    ),
    (
        6.1247, 1.2439,
        "Pollution des eaux au Port de Lomé",
        CategorieEnum.eau,
        "Déversement suspect de liquide sombre dans les caniveaux proches du port. Odeur chimique.",
        2, StatutEnum.en_cours, UrgenceEnum.critique,
        "Direction de l'Eau et de l'Assainissement",
    ),
    (
        6.1503, 1.2294,
        "Bris de clôture au Stade de Kégué",
        CategorieEnum.securite,
        "La clôture du stade est brisée sur 10 mètres permettant des intrusions. Risque de vol de matériel.",
        4, StatutEnum.soumis, UrgenceEnum.faible,
        "Direction de la Sécurité Urbaine",
    ),
    (
        6.1344, 1.2167,
        "Coupure électrique répétée à l'Université de Lomé",
        CategorieEnum.electricite,
        "Le campus connaît des coupures d'électricité quotidiennes perturbant les cours et les examens.",
        3, StatutEnum.en_cours, UrgenceEnum.moyen,
        "Direction de l'Énergie et de l'Électricité",
    ),
    (
        6.1455, 1.2189,
        "Conteneurs débordants à Tokoin Hôpital",
        CategorieEnum.dechets,
        "Les poubelles devant l'hôpital de Tokoin débordent depuis une semaine. Risque sanitaire élevé.",
        4, StatutEnum.rejete, UrgenceEnum.moyen,
        "Direction de la Gestion des Déchets",
    ),
    (
        6.1657, 1.2545,
        "Signalisation absente aux abords de l'aéroport",
        CategorieEnum.autre,
        "Absence de panneaux de signalisation sur la voie d'accès à l'aéroport. Confusion pour les usagers.",
        5, StatutEnum.resolu, UrgenceEnum.faible,
        "Direction des Infrastructures Routières",
    ),
]


async def seed_database() -> None:
    url = os.getenv("DATABASE_URL", DATABASE_URL)
    # Ensure async driver — Neon URLs often ship as plain postgresql://
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    # Strip psycopg2-style query params — asyncpg uses connect_args instead
    from urllib.parse import urlparse, urlencode, parse_qs, urlunparse
    parsed = urlparse(url)
    params = parse_qs(parsed.query, keep_blank_values=True)
    params.pop("sslmode", None)
    params.pop("channel_binding", None)
    clean_query = urlencode({k: v[0] for k, v in params.items()})
    url = urlunparse(parsed._replace(query=clean_query))
    engine = create_async_engine(
        url, echo=False, poolclass=NullPool,
        connect_args={"ssl": True},
    )
    async_session = async_sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Agents
        print("Insertion des agents...")
        agents = [Agent(**a) for a in AGENTS]
        session.add_all(agents)
        print(f"  {len(agents)} agents en attente d'insertion.")

        # Signalements
        print("Insertion des signalements...")
        for lat, lng, title, categorie, description, arrondissement, statut, urgence, service in SIGNALEMENTS:
            s = Signalement(
                title=title,
                categorie=categorie,
                description=description,
                arrondissement=arrondissement,
                statut=statut,
                urgence=urgence,
                service_assigne=service,
                localisation=ST_SetSRID(ST_MakePoint(lng, lat), 4326),
                adresse_approximative=f"Arrondissement {arrondissement}, Lomé",
            )
            session.add(s)

        await session.commit()
        print(f"  {len(agents)} agents insérés.")
        print(f"  {len(SIGNALEMENTS)} signalements insérés.")
        print("Seed terminé avec succès.")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_database())
