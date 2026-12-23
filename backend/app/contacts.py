"""Service for contacts: queries and the rules that touch them."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, rules
from .db import get_row


def _now() -> datetime:
    return rules.utcnow()


def _contact_dict(row) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "email": row.email,
        "phone": row.phone,
        "job_title": row.job_title,
        "organization_id": row.organization_id,
        "status": row.status,
        "created_by": row.created_by,
        "updated_by": row.updated_by,
        "created_at": row.created_at,
        "updated_at": row.updated_at,
    }


def list_contacts(session: Session, status: str | None = None) -> list[dict]:
    stmt = select(models.contacts).order_by(models.contacts.c.name)
    if status is not None:
        stmt = stmt.where(models.contacts.c.status == status)
    return [_contact_dict(row) for row in session.execute(stmt).all()]


def get_contact(session: Session, contact_id: int) -> dict | None:
    contact = get_row(session, models.contacts, contact_id)
    if contact is None:
        return None
    data = _contact_dict(contact)
    org = (
        get_row(session, models.organizations, contact.organization_id)
        if contact.organization_id
        else None
    )
    data["organization"] = {"id": org.id, "name": org.name} if org is not None else None
    data["deals"] = [
        {
            "id": d.id,
            "name": d.name,
            "stage": d.stage,
            "value": d.value,
            "close_date": d.close_date,
        }
        for d in session.execute(
            select(models.deals)
            .where(models.deals.c.main_contact_id == contact_id)
            .order_by(models.deals.c.id)
        )
    ]
    return data


def create_contact(session: Session, payload: dict, user: str | None = None) -> dict:
    now = _now()
    result: Any = session.execute(
        models.contacts.insert().values(
            name=payload["name"],
            email=payload.get("email"),
            phone=payload.get("phone"),
            job_title=payload.get("job_title"),
            organization_id=payload.get("organization_id"),
            status=payload.get("status", "lead"),
            created_by=user,
            updated_by=user,
            created_at=now,
            updated_at=now,
        )
    )
    session.flush()
    contact = get_contact(session, result.inserted_primary_key[0])
    if contact is None:
        raise LookupError("contact not found")
    return contact


def update_contact(
    session: Session, contact_id: int, payload: dict, user: str | None = None
) -> dict | None:
    contact = get_row(session, models.contacts, contact_id)
    if contact is None:
        return None
    fields = {
        k: v for k, v in payload.items() if v is not None or k in ("email", "phone", "job_title")
    }
    fields["updated_at"] = _now()
    if user is not None:
        fields["updated_by"] = user
    session.execute(
        models.contacts.update().where(models.contacts.c.id == contact_id).values(**fields)
    )
    session.flush()
    return get_contact(session, contact_id)


def delete_preview_for(session: Session, contact_id: int) -> dict:
    from .rules import delete_preview

    return delete_preview(session, contact_id=contact_id)


def delete_contact(session: Session, contact_id: int) -> dict:
    """Delete a contact, keeping the deals they were main contact on (unlinked) and deleting their own activities."""
    contact = get_row(session, models.contacts, contact_id)
    if contact is None:
        raise LookupError("contact not found")
    deals = session.execute(
        select(models.deals).where(models.deals.c.main_contact_id == contact_id)
    ).all()
    for deal in deals:
        session.execute(
            models.deals.update()
            .where(models.deals.c.id == deal.id)
            .values(main_contact_id=None, updated_at=rules.utcnow())
        )
    own_activities = session.execute(
        select(models.activities).where(models.activities.c.contact_id == contact_id)
    ).all()
    for activity in own_activities:
        session.execute(models.activities.delete().where(models.activities.c.id == activity.id))
    session.execute(models.contacts.delete().where(models.contacts.c.id == contact_id))
    session.flush()
    return {
        "kept": ["deals"],
        "deleted": ["activities", "contact"],
        "counts": {"kept": len(deals), "deleted": len(own_activities) + 1},
    }
