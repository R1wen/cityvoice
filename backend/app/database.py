import os
from urllib.parse import urlparse, urlencode, parse_qs, urlunparse
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


def _build_engine_url(raw_url: str) -> tuple[str, dict]:
    """Normalize URL for asyncpg: fix driver prefix, strip incompatible SSL params."""
    if raw_url.startswith("postgresql://"):
        raw_url = raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif raw_url.startswith("postgres://"):
        raw_url = raw_url.replace("postgres://", "postgresql+asyncpg://", 1)

    parsed = urlparse(raw_url)
    params = parse_qs(parsed.query, keep_blank_values=True)
    needs_ssl = "sslmode" in params or "channel_binding" in params
    params.pop("sslmode", None)
    params.pop("channel_binding", None)
    clean_query = urlencode({k: v[0] for k, v in params.items()})
    url = urlunparse(parsed._replace(query=clean_query))
    connect_args = {"ssl": True} if needs_ssl else {}
    return url, connect_args


def _get_engine():
    raw_url = os.getenv("DATABASE_URL", "postgresql+asyncpg://user:pass@localhost/cityvoice")
    url, connect_args = _build_engine_url(raw_url)
    return create_async_engine(
        url,
        echo=False,
        future=True,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=10,
        connect_args=connect_args,
    )


def _get_session_factory():
    return async_sessionmaker(
        bind=_get_engine(),
        class_=AsyncSession,
        expire_on_commit=False,
    )


async def get_db():
    factory = _get_session_factory()
    async with factory() as session:
        try:
            yield session
        finally:
            await session.close()
