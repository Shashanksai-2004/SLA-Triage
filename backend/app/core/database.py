"""
Database connection and session management.
Uses SQLAlchemy with connection pooling tuned for Neon PostgreSQL.
"""

from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings
from app.core.logger import setup_logger

logger = setup_logger(__name__)


class Base(DeclarativeBase):
    """Base class for all ORM models."""
    pass


def _build_engine():
    """
    Create SQLAlchemy engine with Neon-compatible settings.
    Neon uses connection pooling via PgBouncer — keep pool_pre_ping=True.
    """
    db_url = settings.effective_database_url

    # Neon requires sslmode=require; append if missing
    if "neon.tech" in db_url and "sslmode" not in db_url:
        connector = "&" if "?" in db_url else "?"
        db_url = f"{db_url}{connector}sslmode=require"

    engine = create_engine(
        db_url,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_timeout=settings.DB_POOL_TIMEOUT,
        pool_pre_ping=True,          # Validate connections before use
        pool_recycle=1800,            # Recycle connections every 30 min
        echo=settings.DEBUG,
    )

    @event.listens_for(engine, "connect")
    def set_timezone(dbapi_conn, _connection_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("SET TIME ZONE 'UTC'")
        cursor.close()

    return engine


engine = _build_engine()

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that yields a database session.
    Ensures session is always cleanly closed after every request,
    even when no database is configured (ML-only mode).
    """
    db: Session = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        # Safely rollback — also handles PendingRollbackError when DB is absent
        try:
            db.rollback()
        except Exception:
            pass
        raise
    finally:
        db.close()


@contextmanager
def db_session() -> Generator[Session, None, None]:
    """
    Context manager for non-FastAPI database operations (scripts, tests).
    """
    db: Session = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def check_db_connection() -> bool:
    """
    Verify database connectivity. Used by health check endpoint.

    Returns:
        True if connected, False otherwise.
    """
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception as exc:
        logger.error("Database connectivity check failed: %s", exc)
        return False


def create_all_tables() -> None:
    """Create all tables defined via ORM models. Used in startup."""
    Base.metadata.create_all(bind=engine)
    logger.info("All database tables created/verified.")
