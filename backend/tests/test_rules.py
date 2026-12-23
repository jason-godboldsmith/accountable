"""Tests for the Accountable schema, seed data and shared rules."""

from __future__ import annotations

from datetime import date

import pytest
from sqlalchemy import inspect, select

from app import models, rules, seed
from app.db import create_schema, make_engine
from app.rows import Deal, Contact


class MemoryStore:
    """Stores deals and contacts in memory, recording stage changes."""

    def __init__(self, deals: list[Deal], contacts: list[Contact]):
        self.deals = {d.id: d for d in deals}
        self.contacts = {c.id: c for c in contacts}
        self.changes: list[tuple] = []

    def get_contact(self, contact_id):
        return self.contacts.get(contact_id)

    def add_stage_change(self, deal_id, from_stage, to_stage, when, changed_by=None):
        self.changes.append((deal_id, from_stage, to_stage, when))


@pytest.fixture()
def db():
    engine = make_engine("sqlite://")
    create_schema(engine)
    yield engine
    engine.dispose()


def _add_org(session, name="Acme"):
    session.execute(
        models.organizations.insert().values(
            name=name, created_at=rules.utcnow(), updated_at=rules.utcnow()
        )
    )
    return session.execute(select(models.organizations.c.id)).scalars().last()


def _add_contact(session, org_id, status="qualified", name="Jane Park"):
    session.execute(
        models.contacts.insert().values(
            name=name,
            status=status,
            organization_id=org_id,
            created_at=rules.utcnow(),
            updated_at=rules.utcnow(),
        )
    )
    return session.execute(select(models.contacts.c.id)).scalars().last()


def _add_deal(session, org_id, contact_id, stage, value, probability, close_date, position=0):
    session.execute(
        models.deals.insert().values(
            name="Renewal",
            organization_id=org_id,
            main_contact_id=contact_id,
            stage=stage,
            value=value,
            probability=probability,
            close_date=close_date,
            position=position,
            created_at=rules.utcnow(),
            updated_at=rules.utcnow(),
        )
    )
    return session.execute(select(models.deals.c.id)).scalars().last()


def test_schema_creates_all_tables(db):
    create_schema(db)
    create_schema(db)  # idempotent
    names = set(inspect(db).get_table_names())
    assert {
        "organizations",
        "contacts",
        "deals",
        "activities",
        "stage_changes",
    } <= names


def test_foreign_keys_are_on(db):
    from sqlalchemy import text

    with db.connect() as connection:
        value = connection.execute(text("PRAGMA foreign_keys")).scalar()
    assert value == 1


def test_indexes_on_link_columns_and_follow_up(db):
    create_schema(db)
    inspector = inspect(db)
    indexed = set()
    for table_name in inspector.get_table_names():
        for index in inspector.get_indexes(table_name):
            columns = index["column_names"] if isinstance(index, dict) else index
            for column in columns:
                indexed.add((table_name, column))
    assert ("activities", "follow_up_date") in indexed
    assert ("deals", "main_contact_id") in indexed
    assert ("contacts", "organization_id") in indexed


def test_seed_counts_and_coverage(db):
    seed.seed(db)
    with db.connect() as connection:
        orgs = connection.execute(select(models.organizations)).all()
        contacts = connection.execute(select(models.contacts)).all()
        deals = connection.execute(select(models.deals)).all()
        activities = connection.execute(select(models.activities)).all()
        changes = connection.execute(select(models.stage_changes)).all()

    assert len(orgs) == 25
    assert len(contacts) == 80
    assert len(deals) == 140
    assert len(activities) == 350
    assert len(changes) > 0

    stages = {deal.stage for deal in deals}
    assert stages == set(rules.STAGES)
    statuses = {contact.status for contact in contacts}
    assert statuses == {"lead", "qualified", "customer"}

    open_deals = [d for d in deals if d.stage in rules.OPEN_STAGES]
    assert any(rules.is_late(rules_deal(d)) for d in open_deals)
    assert any(d.probability != rules.USUAL_PROBABILITY[d.stage] for d in open_deals)

    follow_ups = [a for a in activities if a.follow_up_date is not None]
    assert any(a.follow_up_done for a in follow_ups)
    assert any(a.follow_up_date == rules.today() for a in follow_ups)
    assert any(a.follow_up_date < rules.today() for a in follow_ups)

    contacts_by_id = {c.id: c for c in contacts}
    for deal in deals:
        if deal.stage == "won" and deal.main_contact_id is not None:
            assert contacts_by_id[deal.main_contact_id].status == "customer"


def rules_deal(row) -> Deal:
    return Deal(
        id=row.id,
        name=row.name,
        organization_id=row.organization_id,
        main_contact_id=row.main_contact_id,
        stage=row.stage,
        value=row.value,
        probability=row.probability,
        close_date=row.close_date,
        position=row.position,
    )


def test_seed_is_repeatable(db):
    seed.seed(db)
    with db.connect() as connection:
        first = connection.execute(select(models.deals).order_by(models.deals.c.id)).all()
    seed.seed(db)
    with db.connect() as connection:
        second = connection.execute(select(models.deals).order_by(models.deals.c.id)).all()
    assert [tuple(r) for r in first] == [tuple(r) for r in second]


def test_change_stage_applies_side_effects():
    contact = Contact(id=1, name="Jane Park", status="qualified", organization_id=1)
    deal = Deal(
        id=10,
        name="Renewal",
        organization_id=1,
        main_contact_id=contact.id,
        stage="proposal",
        value=1000,
        probability=50,
        close_date=date(2026, 1, 1),
        position=0,
    )
    store = MemoryStore([deal], [contact])

    rules.change_stage(store, deal, "won")

    assert deal.probability == 100
    assert deal.close_date == rules.today()
    assert contact.status == "customer"
    assert store.changes == [(10, "proposal", "won", store.changes[0][3])]


def test_change_stage_lost_keeps_contact():
    contact = Contact(id=1, name="Jane Park", status="customer", organization_id=1)
    deal = Deal(
        id=10,
        name="Renewal",
        organization_id=1,
        main_contact_id=contact.id,
        stage="negotiation",
        value=1000,
        probability=75,
        close_date=date(2026, 1, 1),
        position=0,
    )
    store = MemoryStore([deal], [contact])

    rules.change_stage(store, deal, "lost")

    assert deal.probability == 0
    assert deal.close_date == rules.today()
    assert contact.status == "customer"


def test_reopen_keeps_close_date_and_status():
    contact = Contact(id=1, name="Jane Park", status="customer", organization_id=1)
    old_close = date(2026, 5, 1)
    deal = Deal(
        id=10,
        name="Renewal",
        organization_id=1,
        main_contact_id=contact.id,
        stage="won",
        value=1000,
        probability=100,
        close_date=old_close,
        position=0,
    )
    store = MemoryStore([deal], [contact])

    rules.change_stage(store, deal, "negotiation")

    assert deal.close_date == old_close
    assert contact.status == "customer"
    assert deal.probability == rules.USUAL_PROBABILITY["negotiation"]


def test_set_by_hand_and_expected_revenue():
    deal = Deal(stage="proposal", value=1000, probability=35, close_date=date(2026, 1, 1))
    assert rules.set_by_hand(deal) is True
    assert rules.expected_revenue(deal) == 350
    deal.probability = 50
    assert rules.set_by_hand(deal) is False


def test_late_rule():
    deal = Deal(
        stage="negotiation",
        value=100,
        probability=50,
        close_date=date(2026, 1, 1),
        position=0,
    )
    today_ = date(2026, 1, 10)
    assert rules.is_late(deal, today_) is True
    assert rules.days_late(deal, today_) == 9

    deal.close_date = today_
    assert rules.is_late(deal, today_) is False

    deal.stage = "won"
    assert rules.is_late(deal, today_) is False

    deal.stage = "negotiation"
    deal.close_date = None
    assert rules.is_late(deal, today_) is False
