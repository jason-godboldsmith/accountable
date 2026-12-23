"""Tests for database URL selection and attribution."""

from __future__ import annotations

from sqlalchemy.orm import sessionmaker

from app import models
from app.db import create_schema, database_url, make_engine
from app import organizations as org_service
from app import contacts as contact_service
from app import deals as deal_service
from app import activities as activity_service


def _session():
    engine = make_engine("sqlite://")
    create_schema(engine)
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    return Session()


def test_database_url_honours_DATABASE_URL(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
    monkeypatch.delenv("ACCOUNTABLE_TEST", raising=False)
    assert database_url() == "postgresql://user:pass@host/db"


def test_database_url_ACCOUNTABLE_TEST_forces_sqlite(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@host/db")
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    url = database_url()
    assert url.startswith("sqlite")


def test_database_url_ACCOUNTABLE_DB_path(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("ACCOUNTABLE_DB", "/tmp/accountable-test.db")
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    assert database_url() == "sqlite:////tmp/accountable-test.db"


def test_database_url_full_url_passthrough(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("ACCOUNTABLE_DB", "postgresql://user:pass@host/db")
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    assert database_url() == "postgresql://user:pass@host/db"


def test_create_organization_records_attribution():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"}, user="alice")
    assert org["created_by"] == "alice"
    assert org["updated_by"] == "alice"
    row = (
        session.execute(models.organizations.select().where(models.organizations.c.id == org["id"]))
        .mappings()
        .first()
    )
    assert row["created_by"] == "alice"
    assert row["updated_by"] == "alice"


def test_update_organization_records_updated_by():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"}, user="alice")
    updated = org_service.update_organization(session, org["id"], {"name": "Acme Co"}, user="bob")
    assert updated is not None
    assert updated["updated_by"] == "bob"
    assert updated["created_by"] == "alice"


def test_create_contact_records_attribution():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"})
    contact = contact_service.create_contact(
        session, {"name": "Jane", "organization_id": org["id"]}, user="alice"
    )
    assert contact["created_by"] == "alice"
    assert contact["updated_by"] == "alice"


def test_create_deal_records_attribution():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"})
    deal = deal_service.create_deal(
        session, {"name": "Renewal", "organization_id": org["id"], "value": 100}, user="alice"
    )
    assert deal["created_by"] == "alice"
    assert deal["updated_by"] == "alice"


def test_move_deal_records_changed_by():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"})
    deal = deal_service.create_deal(
        session, {"name": "Renewal", "organization_id": org["id"], "value": 100, "stage": "new"}
    )
    moved = deal_service.move_deal(session, deal["id"], "qualified", 0, user="alice")
    change = moved["stage_changes"][0]
    assert change["changed_by"] == "alice"


def test_create_activity_records_attribution():
    session = _session()
    org = org_service.create_organization(session, {"name": "Acme"})
    deal = deal_service.create_deal(
        session, {"name": "Renewal", "organization_id": org["id"], "value": 100}
    )
    activity = activity_service.create_activity(
        session, {"description": "hi", "deal_id": deal["id"]}, user="alice"
    )
    assert activity["created_by"] == "alice"
    assert activity["updated_by"] == "alice"
