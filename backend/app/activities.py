"""Service for activities: logging, editing and follow-ups."""

from __future__ import annotations

from datetime import datetime
from typing import Any, cast

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, rules, rows
from .db import get_row


def _now() -> datetime:
    return rules.utcnow()


def _activity_dict(session: Session, activity) -> dict:
    contact = (
        get_row(session, models.contacts, activity.contact_id) if activity.contact_id else None
    )
    return {
        "id": activity.id,
        "type": activity.type,
        "description": activity.description,
        "occurred_at": activity.occurred_at,
        "follow_up_date": activity.follow_up_date,
        "follow_up_done": activity.follow_up_done,
        "deal_id": activity.deal_id,
        "contact_id": activity.contact_id,
        "contact_name": contact.name if contact else None,
        "created_by": activity.created_by,
        "updated_by": activity.updated_by,
        "created_at": activity.created_at,
        "updated_at": activity.updated_at,
    }


def create_activity(session: Session, payload: dict, user: str | None = None) -> dict:
    deal_id = payload.get("deal_id")
    if deal_id is None or get_row(session, models.deals, deal_id) is None:
        raise ValueError("An activity must be linked to a deal")
    contact_id = payload.get("contact_id")
    if contact_id is not None and get_row(session, models.contacts, contact_id) is None:
        raise ValueError("Contact not found")
    if contact_id is not None and payload.get("deal_id") is None:
        raise ValueError("An activity must be linked to a deal")

    now = _now()
    occurred_at = payload.get("occurred_at") or now
    result: Any = session.execute(
        models.activities.insert().values(
            type=payload.get("type", "note"),
            description=payload["description"],
            occurred_at=occurred_at,
            follow_up_date=payload.get("follow_up_date"),
            follow_up_done=False,
            deal_id=deal_id,
            contact_id=contact_id,
            created_by=user,
            updated_by=user,
            created_at=now,
            updated_at=now,
        )
    )
    session.flush()
    return _activity_dict(
        session, get_row(session, models.activities, result.inserted_primary_key[0])
    )


def update_activity(
    session: Session, activity_id: int, payload: dict, user: str | None = None
) -> dict | None:
    activity = cast(rows.Activity, get_row(session, models.activities, activity_id))
    if activity is None:
        return None
    if "description" in payload and payload["description"] is not None:
        activity.description = payload["description"]
    if "type" in payload and payload["type"] is not None:
        activity.type = payload["type"]
    if "occurred_at" in payload and payload["occurred_at"] is not None:
        activity.occurred_at = payload["occurred_at"]
    if "follow_up_date" in payload:
        activity.follow_up_date = payload["follow_up_date"]
    if "follow_up_done" in payload and payload["follow_up_done"] is not None:
        activity.follow_up_done = payload["follow_up_done"]
    if "contact_id" in payload:
        activity.contact_id = payload["contact_id"]
    activity.updated_at = _now()
    if user is not None:
        activity.updated_by = user
    session.flush()
    return _activity_dict(session, activity)


def delete_activity(session: Session, activity_id: int) -> dict:
    activity = get_row(session, models.activities, activity_id)
    if activity is None:
        raise LookupError("activity not found")
    session.execute(models.activities.delete().where(models.activities.c.id == activity_id))
    session.flush()
    return {"deleted": ["activity"], "counts": {"deleted": 1}}


def set_follow_up_done(session: Session, activity_id: int, done: bool) -> dict | None:
    activity = cast(rows.Activity, get_row(session, models.activities, activity_id))
    if activity is None:
        return None
    activity.follow_up_done = done
    activity.updated_at = _now()
    session.flush()
    return _activity_dict(session, activity)


def timeline_for_deal(session: Session, deal_id: int) -> list[dict]:
    activities = session.execute(
        select(models.activities)
        .where(models.activities.c.deal_id == deal_id)
        .order_by(models.activities.c.occurred_at.desc())
    ).all()
    changes = session.execute(
        select(models.stage_changes)
        .where(models.stage_changes.c.deal_id == deal_id)
        .order_by(models.stage_changes.c.changed_at.desc())
    ).all()
    entries = [
        {"kind": "activity", "activity": _activity_dict(session, a), "at": a.occurred_at}
        for a in activities
    ] + [
        {
            "kind": "stage_change",
            "stage_change": {
                "id": s.id,
                "deal_id": s.deal_id,
                "from_stage": s.from_stage,
                "to_stage": s.to_stage,
                "changed_at": s.changed_at,
            },
            "at": s.changed_at,
        }
        for s in changes
    ]
    return sorted(entries, key=lambda e: e["at"], reverse=True)


def _contact_activity_entries(session: Session, contact_id: int) -> list[dict]:
    own = session.execute(
        select(models.activities)
        .where(models.activities.c.contact_id == contact_id)
        .order_by(models.activities.c.occurred_at.desc())
    ).all()
    deal_ids = [
        row.id
        for row in session.execute(
            select(models.deals.c.id).where(models.deals.c.main_contact_id == contact_id)
        )
    ]
    related = []
    if deal_ids:
        related = session.execute(
            select(models.activities)
            .where(models.activities.c.deal_id.in_(deal_ids))
            .order_by(models.activities.c.occurred_at.desc())
        ).all()
    seen: set[int] = set()
    entries = []
    for activity in list(own) + list(related):
        if activity.id in seen:
            continue
        seen.add(activity.id)
        entries.append(
            {
                "kind": "activity",
                "activity": _activity_dict(session, activity),
                "at": activity.occurred_at,
            }
        )
    return sorted(entries, key=lambda e: e["at"], reverse=True)


def timeline_for_contact(session: Session, contact_id: int) -> list[dict]:
    entries = _contact_activity_entries(session, contact_id)
    deal_ids = [
        row.id
        for row in session.execute(
            select(models.deals.c.id).where(models.deals.c.main_contact_id == contact_id)
        )
    ]
    changes = []
    if deal_ids:
        changes = session.execute(
            select(models.stage_changes)
            .where(models.stage_changes.c.deal_id.in_(deal_ids))
            .order_by(models.stage_changes.c.changed_at.desc())
        ).all()
    deal_names = (
        {
            row.id: row.name
            for row in session.execute(select(models.deals).where(models.deals.c.id.in_(deal_ids)))
        }
        if deal_ids
        else {}
    )
    for change in changes:
        entries.append(
            {
                "kind": "stage_change",
                "stage_change": {
                    "id": change.id,
                    "deal_id": change.deal_id,
                    "deal_name": deal_names.get(change.deal_id),
                    "from_stage": change.from_stage,
                    "to_stage": change.to_stage,
                    "changed_at": change.changed_at,
                },
                "at": change.changed_at,
            }
        )
    return sorted(entries, key=lambda e: e["at"], reverse=True)
