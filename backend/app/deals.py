"""Service for deals: queries, moves and the rules that touch them."""

from __future__ import annotations

from datetime import datetime
from typing import Any, cast

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, rules, rows
from .db import get_row, list_rows


def _now() -> datetime:
    return rules.utcnow()


class _SessionStore:
    """Adapts the session to the rules' ``Store`` protocol."""

    def __init__(self, session: Session):
        self.session = session

    def get_contact(self, contact_id: int) -> rows.Contact | None:
        contact = get_row(self.session, models.contacts, contact_id)
        return rows.contact_from_row(contact) if contact else None

    def add_stage_change(self, deal_id, from_stage, to_stage, when, changed_by=None):
        self.session.execute(
            models.stage_changes.insert().values(
                deal_id=deal_id,
                from_stage=from_stage,
                to_stage=to_stage,
                changed_by=changed_by,
                changed_at=when,
            )
        )


def _enrich(session: Session, deal) -> dict:
    deal_row = rows.deal_from_row(deal)
    today_ = rules.today()
    org = (
        get_row(session, models.organizations, deal.organization_id)
        if deal.organization_id
        else None
    )
    contact = (
        get_row(session, models.contacts, deal.main_contact_id) if deal.main_contact_id else None
    )
    return {
        "id": deal.id,
        "name": deal.name,
        "organization_id": deal.organization_id,
        "main_contact_id": deal.main_contact_id,
        "stage": deal.stage,
        "value": deal.value,
        "probability": deal.probability,
        "close_date": deal.close_date,
        "position": deal.position,
        "created_by": deal.created_by,
        "updated_by": deal.updated_by,
        "created_at": deal.created_at,
        "updated_at": deal.updated_at,
        "expected_revenue": rules.expected_revenue(deal_row),
        "days_late": rules.days_late(deal_row, today_),
        "is_late": rules.is_late(deal_row, today_),
        "set_by_hand": rules.set_by_hand(deal_row),
        "organization_name": org.name if org else None,
        "main_contact_name": contact.name if contact else None,
    }


def _deal_dict(session: Session, deal) -> dict:
    data = _enrich(session, deal)
    data["activities"] = [
        {
            "id": a.id,
            "type": a.type,
            "description": a.description,
            "occurred_at": a.occurred_at,
            "follow_up_date": a.follow_up_date,
            "follow_up_done": a.follow_up_done,
            "deal_id": a.deal_id,
            "contact_id": a.contact_id,
        }
        for a in session.execute(
            select(models.activities)
            .where(models.activities.c.deal_id == deal.id)
            .order_by(models.activities.c.occurred_at.desc())
        )
    ]
    data["stage_changes"] = [
        {
            "id": s.id,
            "deal_id": s.deal_id,
            "from_stage": s.from_stage,
            "to_stage": s.to_stage,
            "changed_by": s.changed_by,
            "changed_at": s.changed_at,
        }
        for s in session.execute(
            select(models.stage_changes)
            .where(models.stage_changes.c.deal_id == deal.id)
            .order_by(models.stage_changes.c.changed_at.desc())
        )
    ]
    return data


def list_deals(session: Session, stage: str | None = None) -> list[dict]:
    stmt = select(models.deals).order_by(
        models.deals.c.close_date.is_(None),
        models.deals.c.close_date,
        models.deals.c.position,
        models.deals.c.id,
    )
    if stage is not None:
        stmt = stmt.where(models.deals.c.stage == stage)
    return [_enrich(session, row) for row in session.execute(stmt).all()]


def get_deal(session: Session, deal_id: int) -> dict | None:
    deal = get_row(session, models.deals, deal_id)
    if deal is None:
        return None
    return _deal_dict(session, deal)


def _make_customer(session: Session, contact_id: int, when: datetime) -> None:
    contact = get_row(session, models.contacts, contact_id)
    if contact is not None and contact.status != "customer":
        session.execute(
            models.contacts.update()
            .where(models.contacts.c.id == contact_id)
            .values(status="customer", updated_at=when)
        )


def create_deal(session: Session, payload: dict, user: str | None = None) -> dict:
    stage = payload.get("stage", "new")
    probability = payload.get("probability")
    if probability is None:
        probability = rules.USUAL_PROBABILITY[stage]
    now = _now()
    close_date = payload.get("close_date")
    if stage in ("won", "lost") and close_date is None:
        close_date = now.date()
    result: Any = session.execute(
        models.deals.insert().values(
            name=payload["name"],
            organization_id=payload.get("organization_id"),
            main_contact_id=payload.get("main_contact_id"),
            stage=stage,
            value=payload["value"],
            probability=probability,
            close_date=close_date,
            position=payload.get("position", 0),
            created_by=user,
            updated_by=user,
            created_at=now,
            updated_at=now,
        )
    )
    session.flush()
    deal_id = result.inserted_primary_key[0]
    if stage == "won" and payload.get("main_contact_id"):
        _make_customer(session, payload["main_contact_id"], now)
    deal = get_deal(session, deal_id)
    if deal is None:
        raise LookupError("deal not found")
    return deal


def _apply_change(
    session: Session, deal: rows.Deal, new_stage: str, changed_by: str | None = None
) -> None:
    """Apply a stage change through the one shared rule, then write it back."""
    deal_row = rows.deal_from_row(deal)
    rules.change_stage(
        _SessionStore(session), deal_row, new_stage, when=_now(), changed_by=changed_by
    )
    deal_id = deal.id
    assert deal_id is not None
    session.execute(
        models.deals.update()
        .where(models.deals.c.id == deal_id)
        .values(
            stage=deal_row.stage,
            probability=deal_row.probability,
            close_date=deal_row.close_date,
            updated_at=deal_row.updated_at,
            updated_by=changed_by,
        )
    )
    if new_stage == "won":
        main_contact_id = deal.main_contact_id
        if main_contact_id is not None:
            _make_customer(session, main_contact_id, _now())
    session.flush()


def update_deal(
    session: Session, deal_id: int, payload: dict, user: str | None = None
) -> dict | None:
    deal = cast(rows.Deal, get_row(session, models.deals, deal_id))
    if deal is None:
        return None

    stage = payload.get("stage")
    if stage is not None and stage != deal.stage:
        _apply_change(session, deal, stage, changed_by=user)
        payload = {
            k: v for k, v in payload.items() if k not in ("stage", "probability", "close_date")
        }
    else:
        if "probability" in payload and payload["probability"] is not None:
            deal.probability = payload["probability"]
        if "value" in payload and payload["value"] is not None:
            deal.value = payload["value"]
        if "close_date" in payload:
            deal.close_date = payload["close_date"]
        if "name" in payload and payload["name"] is not None:
            deal.name = payload["name"]
        if payload.get("organization_id") is not None:
            deal.organization_id = payload["organization_id"]
        if "main_contact_id" in payload and payload["main_contact_id"] is not None:
            deal.main_contact_id = payload["main_contact_id"]
        deal.updated_at = _now()

    session.flush()
    deal_id: int | None = deal.id
    assert deal_id is not None
    return get_deal(session, deal_id)


def move_deal(
    session: Session, deal_id: int, stage: str, index: int, user: str | None = None
) -> dict:
    """Move a deal to ``stage`` at position ``index`` within that stage's cards."""
    deal = cast(rows.Deal, get_row(session, models.deals, deal_id))
    if deal is None:
        raise LookupError("deal not found")

    same_stage = [
        rows.deal_from_row(row)
        for row in list_rows(
            session,
            select(models.deals)
            .where(models.deals.c.stage == stage)
            .order_by(models.deals.c.position, models.deals.c.id),
        )
    ]
    deal_id_ = deal.id
    assert deal_id_ is not None
    if deal_id_ not in [d.id for d in same_stage]:
        same_stage = list(same_stage) + [deal]
    order = [d.id for d in same_stage if d.id != deal_id_]
    index = max(0, min(index, len(order)))
    order.insert(index, deal_id_)
    by_id = {d.id: d for d in same_stage}
    for position, deal_id__ in enumerate(order):
        by_id[deal_id__].position = position
        session.execute(
            models.deals.update().where(models.deals.c.id == deal_id__).values(position=position)
        )

    if stage != deal.stage:
        _apply_change(session, deal, stage, changed_by=user)

    session.flush()
    deal = get_deal(session, deal_id)
    if deal is None:
        raise LookupError("deal not found")
    return deal


def delete_preview_for(session: Session, deal_id: int) -> dict:
    from .rules import delete_preview

    return delete_preview(session, deal_id=deal_id)


def delete_deal(session: Session, deal_id: int) -> dict:
    """Delete a deal, keeping its organization and main contact and deleting its activities and stage changes."""
    deal = get_row(session, models.deals, deal_id)
    if deal is None:
        raise LookupError("deal not found")
    activities = session.execute(
        select(models.activities).where(models.activities.c.deal_id == deal_id)
    ).all()
    changes = session.execute(
        select(models.stage_changes).where(models.stage_changes.c.deal_id == deal_id)
    ).all()
    for activity in activities:
        session.execute(models.activities.delete().where(models.activities.c.id == activity.id))
    for change in changes:
        session.execute(models.stage_changes.delete().where(models.stage_changes.c.id == change.id))
    session.execute(models.deals.delete().where(models.deals.c.id == deal_id))
    session.flush()
    return {
        "kept": ["organization", "main_contact"],
        "deleted": ["activities", "stage_changes", "deal"],
        "counts": {"kept": 2, "deleted": len(activities) + len(changes) + 1},
    }
