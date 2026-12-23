"""Database connection and schema creation for Accountable.

Honours DATABASE_URL for Postgres (Supabase) in production and tests. Tests
always run on their own SQLite database: set ACCOUNTABLE_TEST=1 to force
SQLite regardless of DATABASE_URL, so CI needs no secrets and never touches
Supabase.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = ROOT / "data" / "accountable.db"


def database_url() -> str:
    """Return the database URL.

    ACCOUNTABLE_TEST forces the local SQLite database so tests never touch
    Supabase, even when DATABASE_URL is set in the environment.
    """
    if os.environ.get("ACCOUNTABLE_TEST"):
        value = os.environ.get("ACCOUNTABLE_DB")
        if not value:
            return f"sqlite:///{DEFAULT_DB_PATH}"
        if value.startswith("sqlite") or "://" in value:
            return value
        return f"sqlite:///{value}"
    env = os.environ.get("DATABASE_URL")
    if env:
        return env
    value = os.environ.get("ACCOUNTABLE_DB")
    if not value:
        return f"sqlite:///{DEFAULT_DB_PATH}"
    if value.startswith("sqlite") or "://" in value:
        return value
    return f"sqlite:///{value}"


def make_engine(url: str | None = None) -> Engine:
    target_url = url or database_url()
    engine = create_engine(target_url, future=True)

    if target_url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _sqlite_foreign_keys(dbapi_connection, _record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


engine = make_engine()


def create_schema(engine_: Engine | None = None) -> None:
    """Create every table if it is missing. There is no migration tool."""
    from . import models

    target = engine_ or engine
    url = str(target.url)
    if url.startswith("sqlite"):
        Path(str(target.url.database)).parent.mkdir(parents=True, exist_ok=True)
    models.metadata.create_all(target)


class Row(dict):
    """A mutable database row with attribute access (row.id, row["id"])."""

    def __getattr__(self, name):
        try:
            return self[name]
        except KeyError as error:
            raise AttributeError(name) from error


def list_rows(session, statement) -> list[Row]:
    """Fetch many rows from a Core query as mutable Row objects."""
    return [Row(row) for row in session.execute(statement).mappings().all()]


def get_row(session, table, record_id) -> Row | None:
    """Fetch one row from a Core table by primary key, or None."""
    from sqlalchemy import select

    row = session.execute(select(table).where(table.c.id == record_id)).mappings().first()
    return Row(row) if row is not None else None


def inserted_id(result: Any) -> Any:
    """Return the primary key of a just-inserted row (Core does not type it)."""
    return result.inserted_primary_key[0]
