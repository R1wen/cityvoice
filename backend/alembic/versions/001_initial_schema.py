"""Initial schema CityVoice — PostGIS + signalements + votes + historique + agents

Revision ID: 001
Revises:
Create Date: 2026-06-10
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID, ENUM as PG_ENUM
from geoalchemy2 import Geometry

revision = "001"
down_revision = None
branch_labels = None
depends_on = None

# Pre-built ENUM types with create_type=False — SQLAlchemy will NOT auto-create them
categorieenum = PG_ENUM(
    "route", "eau", "electricite", "dechets", "securite", "autre",
    name="categorieenum", create_type=False
)
statutenum = PG_ENUM(
    "soumis", "en_cours", "resolu", "rejete",
    name="statutenum", create_type=False
)
urgenceenum = PG_ENUM(
    "faible", "moyen", "critique",
    name="urgenceenum", create_type=False
)


def upgrade() -> None:
    conn = op.get_bind()

    # Extensions
    conn.execute(sa.text("CREATE EXTENSION IF NOT EXISTS postgis"))
    conn.execute(sa.text("CREATE EXTENSION IF NOT EXISTS pgcrypto"))

    # Enums — safe idempotent creation
    conn.execute(sa.text("""
        DO $$ BEGIN
            CREATE TYPE categorieenum AS ENUM (
                'route', 'eau', 'electricite', 'dechets', 'securite', 'autre'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$
    """))
    conn.execute(sa.text("""
        DO $$ BEGIN
            CREATE TYPE statutenum AS ENUM (
                'soumis', 'en_cours', 'resolu', 'rejete'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$
    """))
    conn.execute(sa.text("""
        DO $$ BEGIN
            CREATE TYPE urgenceenum AS ENUM (
                'faible', 'moyen', 'critique'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$
    """))

    # Séquence + fonction trigger numero_ticket
    conn.execute(sa.text("CREATE SEQUENCE IF NOT EXISTS ticket_seq START 1"))
    conn.execute(sa.text("""
        CREATE OR REPLACE FUNCTION generate_ticket_number()
        RETURNS trigger AS $$
        BEGIN
            NEW.numero_ticket := 'CV-' || EXTRACT(YEAR FROM NOW())::text
                                 || '-' || LPAD(nextval('ticket_seq')::text, 5, '0');
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
    """))

    # Table agents
    op.create_table(
        "agents",
        sa.Column("id", UUID(as_uuid=True),
                  server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("nom", sa.String(200), nullable=False),
        sa.Column("email", sa.String(200), nullable=False, unique=True),
        sa.Column("arrondissement", sa.Integer(), nullable=False),
        sa.Column("service", sa.String(100), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
    )

    # Table signalements
    op.create_table(
        "signalements",
        sa.Column("id", UUID(as_uuid=True),
                  server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("numero_ticket", sa.String(20), unique=True, nullable=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("categorie", categorieenum, nullable=False),
        sa.Column("sous_categorie", sa.String(100), nullable=True),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("photo_url", sa.String(500), nullable=True),
        sa.Column("localisation", Geometry("POINT", srid=4326), nullable=True),
        sa.Column("adresse_approximative", sa.String(300), nullable=True),
        sa.Column("arrondissement", sa.Integer(), nullable=False),
        sa.Column("statut", statutenum, server_default="soumis", nullable=False),
        sa.Column("urgence", urgenceenum, nullable=True),
        sa.Column("score_ia", sa.Float(), nullable=True),
        sa.Column("categorie_ia", sa.String(50), nullable=True),
        sa.Column("service_assigne", sa.String(100), nullable=True),
        sa.Column("email_citoyen", sa.String(200), nullable=True),
        sa.Column("nombre_votes", sa.Integer(), server_default="0", nullable=False),
        sa.Column("est_doublon", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("ticket_parent_id", UUID(as_uuid=True),
                  sa.ForeignKey("signalements.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
        sa.Column("resolu_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("photo_resolution_url", sa.String(500), nullable=True),
        sa.Column("commentaire_resolution", sa.Text(), nullable=True),
    )

    # Trigger numero_ticket
    conn.execute(sa.text("""
        CREATE TRIGGER set_ticket_number
        BEFORE INSERT ON signalements
        FOR EACH ROW WHEN (NEW.numero_ticket IS NULL)
        EXECUTE FUNCTION generate_ticket_number()
    """))

    # Table votes
    op.create_table(
        "votes",
        sa.Column("id", UUID(as_uuid=True),
                  server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("signalement_id", UUID(as_uuid=True),
                  sa.ForeignKey("signalements.id", ondelete="CASCADE"), nullable=False),
        sa.Column("ip_address", sa.String(45), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("signalement_id", "ip_address", name="uq_vote_signalement_ip"),
    )

    # Table historique_statuts
    op.create_table(
        "historique_statuts",
        sa.Column("id", UUID(as_uuid=True),
                  server_default=sa.text("gen_random_uuid()"), primary_key=True),
        sa.Column("signalement_id", UUID(as_uuid=True),
                  sa.ForeignKey("signalements.id", ondelete="CASCADE"), nullable=False),
        sa.Column("ancien_statut", sa.String(50), nullable=False),
        sa.Column("nouveau_statut", sa.String(50), nullable=False),
        sa.Column("commentaire", sa.Text(), nullable=True),
        sa.Column("agent_id", sa.String(100), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True),
                  server_default=sa.text("now()"), nullable=False),
    )

    # Index B-tree
    op.create_index("ix_signalements_statut", "signalements", ["statut"])
    op.create_index("ix_signalements_categorie", "signalements", ["categorie"])
    op.create_index("ix_signalements_arrondissement", "signalements", ["arrondissement"])
    op.create_index("ix_signalements_created_at", "signalements", ["created_at"])
    op.create_index("ix_signalements_numero_ticket", "signalements", ["numero_ticket"])

    # Index GIST spatial
    op.create_index(
        "ix_signalements_localisation",
        "signalements",
        ["localisation"],
        postgresql_using="gist",
    )


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("DROP TRIGGER IF EXISTS set_ticket_number ON signalements"))
    op.drop_index("ix_signalements_localisation", table_name="signalements")
    op.drop_index("ix_signalements_numero_ticket", table_name="signalements")
    op.drop_index("ix_signalements_created_at", table_name="signalements")
    op.drop_index("ix_signalements_arrondissement", table_name="signalements")
    op.drop_index("ix_signalements_categorie", table_name="signalements")
    op.drop_index("ix_signalements_statut", table_name="signalements")
    op.drop_table("historique_statuts")
    op.drop_table("votes")
    op.drop_table("signalements")
    op.drop_table("agents")
    conn.execute(sa.text("DROP FUNCTION IF EXISTS generate_ticket_number()"))
    conn.execute(sa.text("DROP SEQUENCE IF EXISTS ticket_seq"))
    conn.execute(sa.text("DROP TYPE IF EXISTS urgenceenum"))
    conn.execute(sa.text("DROP TYPE IF EXISTS statutenum"))
    conn.execute(sa.text("DROP TYPE IF EXISTS categorieenum"))
