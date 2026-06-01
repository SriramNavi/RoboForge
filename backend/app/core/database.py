from collections.abc import Generator

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlmodel import Session, SQLModel, create_engine

from app.core.config import get_settings


def _engine_kwargs(database_url: str) -> dict:
    if database_url.startswith("sqlite"):
        return {"connect_args": {"check_same_thread": False}}
    return {}


settings = get_settings()
engine: Engine = create_engine(settings.database_url, echo=False, **_engine_kwargs(settings.database_url))


def create_db_and_tables() -> None:
    from app.models import course, lab, lesson, lms, module, payment, progress, purchase, resource, user, waitlist  # noqa: F401

    SQLModel.metadata.create_all(engine)
    _ensure_sqlite_lab_preview_columns()


def _ensure_sqlite_lab_preview_columns() -> None:
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as connection:
        inspector = inspect(connection)
        table_names = set(inspector.get_table_names())
        if "labs" in table_names:
            lab_columns = {column["name"] for column in inspector.get_columns("labs")}
            additions = {
                "preview_duration_seconds": "ALTER TABLE labs ADD COLUMN preview_duration_seconds INTEGER NOT NULL DEFAULT 180",
                "requires_course_unlock": "ALTER TABLE labs ADD COLUMN requires_course_unlock BOOLEAN NOT NULL DEFAULT 1",
                "allow_guest_preview": "ALTER TABLE labs ADD COLUMN allow_guest_preview BOOLEAN NOT NULL DEFAULT 1",
            }
            for column, statement in additions.items():
                if column not in lab_columns:
                    connection.execute(text(statement))
        if "lab_progress" in table_names:
            progress_columns = {column["name"] for column in inspector.get_columns("lab_progress")}
            additions = {
                "preview_seconds_used": "ALTER TABLE lab_progress ADD COLUMN preview_seconds_used INTEGER NOT NULL DEFAULT 0",
                "preview_expired": "ALTER TABLE lab_progress ADD COLUMN preview_expired BOOLEAN NOT NULL DEFAULT 0",
            }
            for column, statement in additions.items():
                if column not in progress_columns:
                    connection.execute(text(statement))


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
