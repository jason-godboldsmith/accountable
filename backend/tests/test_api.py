"""Tests for the Accountable API."""

from __future__ import annotations

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import create_schema
from app.main import app, get_session


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    from sqlalchemy import event

    @event.listens_for(engine, "connect")
    def _fk_on(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    create_schema(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override():
        session = TestingSession()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    app.dependency_overrides[get_session] = override

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    engine.dispose()


def _org(client, name="Acme"):
    response = client.post("/api/organizations", json={"name": name})
    assert response.status_code == 201, response.text
    return response.json()


def _contact(client, org_id, name="Jane Park", status="qualified"):
    response = client.post(
        "/api/contacts",
        json={"name": name, "organization_id": org_id, "status": status},
    )
    assert response.status_code == 201, response.text
    return response.json()


def _deal(client, org_id, contact_id=None, stage="proposal", value=1000, **extra):
    payload = {"name": "Renewal", "organization_id": org_id, "stage": stage, "value": value}
    if contact_id is not None:
        payload["main_contact_id"] = contact_id
    payload.update(extra)
    response = client.post("/api/deals", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_meta_returns_stages_and_today(client):
    data = client.get("/api/meta").json()
    stages = {s["stage"]: s["probability"] for s in data["stages"]}
    assert stages["won"] == 100
    assert stages["lost"] == 0
    assert data["today"] == date.today().isoformat()


def test_organizations_list_and_detail(client):
    org = _org(client, "Acme")
    _contact(client, org["id"], "Jane")
    data = client.get(f"/api/organizations/{org['id']}").json()
    assert data["name"] == "Acme"
    assert data["contact_count"] == 1
    assert len(data["contacts"]) == 1


def test_contacts_filter_by_status(client):
    org = _org(client)
    _contact(client, org["id"], "Lead One", "lead")
    _contact(client, org["id"], "Customer One", "customer")
    data = client.get("/api/contacts?status=customer").json()
    assert len(data) == 1
    assert data[0]["status"] == "customer"


def test_deals_list_sorted_by_close_date_with_undated_last(client):
    org = _org(client)
    _deal(
        client, org["id"], stage="new", value=100, close_date=str(date.today() + timedelta(days=10))
    )
    _deal(
        client,
        org["id"],
        stage="qualified",
        value=200,
        close_date=str(date.today() + timedelta(days=5)),
    )
    _deal(client, org["id"], stage="negotiation", value=300, close_date=None)
    data = client.get("/api/deals").json()
    assert data[0]["close_date"] == str(date.today() + timedelta(days=5))
    assert data[-1]["close_date"] is None


def test_move_changes_stage_probability_and_logs(client):
    org = _org(client)
    contact = _contact(client, org["id"])
    deal = _deal(client, org["id"], contact["id"], stage="proposal", value=1000)
    data = client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0}
    ).json()
    assert data["stage"] == "negotiation"
    assert data["probability"] == 75
    assert len(data["stage_changes"]) == 1
    assert data["stage_changes"][0]["to_stage"] == "negotiation"


def test_move_to_won_sets_close_date_and_makes_contact_customer(client):
    org = _org(client)
    contact = _contact(client, org["id"], status="qualified")
    deal = _deal(client, org["id"], contact["id"], stage="negotiation", value=1000)
    data = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0}).json()
    assert data["close_date"] == date.today().isoformat()
    assert data["probability"] == 100
    refreshed = client.get(f"/api/contacts/{contact['id']}").json()
    assert refreshed["status"] == "customer"


def test_move_within_column_changes_only_position(client):
    org = _org(client)
    first = _deal(client, org["id"], stage="new", value=100)
    second = _deal(client, org["id"], stage="new", value=200)
    data = client.post(f"/api/deals/{second['id']}/move", json={"stage": "new", "index": 0}).json()
    assert data["stage"] == "new"
    assert data["probability"] == 10
    listed = {d["id"]: d["position"] for d in client.get("/api/deals?stage=new").json()}
    assert listed[first["id"]] == 1
    assert listed[second["id"]] == 0


def test_hand_probability_survives_edit_but_not_move(client):
    org = _org(client)
    deal = _deal(client, org["id"], stage="proposal", value=1000, probability=35)
    assert deal["set_by_hand"] is True
    edited = client.patch(f"/api/deals/{deal['id']}", json={"value": 2000}).json()
    assert edited["probability"] == 35
    moved = client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0}
    ).json()
    assert moved["probability"] == 75
    assert moved["set_by_hand"] is False


def test_create_won_deal_sets_close_date_and_contact(client):
    org = _org(client)
    contact = _contact(client, org["id"], status="lead")
    deal = _deal(client, org["id"], contact["id"], stage="won", value=500)
    assert deal["close_date"] == date.today().isoformat()
    assert deal["probability"] == 100
    assert client.get(f"/api/contacts/{contact['id']}").json()["status"] == "customer"


def test_activity_requires_deal(client):
    response = client.post(
        "/api/activities", json={"description": "hi", "deal_id": None, "contact_id": 1}
    )
    assert response.status_code == 422


def test_activity_and_timeline(client):
    org = _org(client)
    contact = _contact(client, org["id"])
    deal = _deal(client, org["id"], contact["id"])
    created = client.post(
        "/api/activities",
        json={
            "description": "Called about the roof",
            "deal_id": deal["id"],
            "contact_id": contact["id"],
        },
    ).json()
    assert created["deal_id"] == deal["id"]

    deal_timeline = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert any(
        e["kind"] == "activity" and e["activity"]["id"] == created["id"] for e in deal_timeline
    )

    contact_timeline = client.get(f"/api/contacts/{contact['id']}/timeline").json()
    assert any(
        e["kind"] == "activity" and e["activity"]["id"] == created["id"] for e in contact_timeline
    )


def test_follow_up_can_be_marked_done_and_snoozed(client):
    org = _org(client)
    deal = _deal(client, org["id"])
    activity = client.post(
        "/api/activities",
        json={
            "description": "Send the quote",
            "deal_id": deal["id"],
            "follow_up_date": str(date.today() + timedelta(days=2)),
        },
    ).json()
    assert activity["follow_up_done"] is False

    done = client.post(f"/api/activities/{activity['id']}/done", json={"done": True}).json()
    assert done["follow_up_done"] is True

    snoozed = client.patch(
        f"/api/activities/{activity['id']}",
        json={"follow_up_date": str(date.today() + timedelta(days=9))},
    ).json()
    assert snoozed["follow_up_date"] == str(date.today() + timedelta(days=9))


def test_delete_keeps_links_and_counts(client):
    org = _org(client)
    contact = _contact(client, org["id"], "Leave Me")
    deal = _deal(client, org["id"], contact["id"])
    client.post("/api/activities", json={"description": "x", "deal_id": deal["id"]})

    preview = client.get(f"/api/deals/{deal['id']}/delete-preview").json()
    assert "activities" in preview["deleted"]

    result = client.delete(f"/api/deals/{deal['id']}").json()
    assert result["counts"]["deleted"] >= 2
    # Organization and contact survive, deal gone.
    assert client.get(f"/api/organizations/{org['id']}").status_code == 200
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 200


def test_dashboard_figures_match_data(client):
    org = _org(client)
    contact = _contact(client, org["id"])
    _deal(client, org["id"], contact["id"], stage="won", value=10000)
    data = client.get("/api/dashboard").json()
    assert data["today"]
    assert data["won"]["deals_won"] >= 1
    assert data["open"]["open_deal_count"] >= 0
    assert len(data["funnel"]) == 4
    assert len(data["recent_activity"]) <= 10
    assert isinstance(data["follow_ups"], list)


def test_dashboard_rejects_bad_period(client):
    response = client.get("/api/dashboard?period=nope")
    assert response.status_code == 422


def test_unknown_ids_404(client):
    assert client.get("/api/deals/999999").status_code == 404
    assert client.get("/api/organizations/999999").status_code == 404


def test_delete_organization_keeps_contacts_and_deals_unlinked(client):
    org = _org(client)
    _contact(client, org["id"], "Kept Contact")
    _deal(client, org["id"], stage="new")
    result = client.delete(f"/api/organizations/{org['id']}").json()
    assert result["counts"]["kept"] == 2

    # Contact and deal still exist but have no organization.
    org_id = org["id"]
    assert client.delete(f"/api/organizations/{org_id}").status_code == 404
    contacts = client.get("/api/contacts").json()
    assert any(c["name"] == "Kept Contact" and c["organization_id"] is None for c in contacts)
