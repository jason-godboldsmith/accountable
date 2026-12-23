"""Service for organizations: queries and the rules that touch them."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models, rules
from .db import get_row


def _now() -> datetime:
    return rules.utcnow()


def _with_counts(session: Session, rows):
    contact_counts = {
        row[0]: row[1]
        for row in session.execute(
            select(models.contacts.c.organization_id, func.count())
            .where(models.contacts.c.organization_id.isnot(None))
            .group_by(models.contacts.c.organization_id)
        ).all()
    }
    open_counts = {
        row[0]: row[1]
        for row in session.execute(
            select(models.deals.c.organization_id, func.count())
            .where(models.deals.c.stage.in_(rules.OPEN_STAGES))
            .group_by(models.deals.c.organization_id)
        ).all()
    }
    open_values = {
        row[0]: row[1]
        for row in session.execute(
            select(models.deals.c.organization_id, func.coalesce(func.sum(models.deals.c.value), 0))
            .where(models.deals.c.stage.in_(rules.OPEN_STAGES))
            .group_by(models.deals.c.organization_id)
        ).all()
    }
    result = []
    for row in rows:
        result.append(
            {
                "id": row.id,
                "name": row.name,
                "website": row.website,
                "industry": row.industry,
                "notes": row.notes,
                "created_by": row.created_by,
                "updated_by": row.updated_by,
                "created_at": row.created_at,
                "updated_at": row.updated_at,
                "contact_count": contact_counts.get(row.id, 0),
                "open_deal_count": open_counts.get(row.id, 0),
                "open_value": open_values.get(row.id, 0),
            }
        )
    return result


def list_organizations(session: Session) -> list[dict]:
    rows = session.execute(select(models.organizations).order_by(models.organizations.c.name)).all()
    return _with_counts(session, rows)


def get_organization(session: Session, org_id: int) -> dict | None:
    org = get_row(session, models.organizations, org_id)
    if org is None:
        return None
    data = _with_counts(session, [org])[0]
    data["contacts"] = [
        {
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "phone": c.phone,
            "job_title": c.job_title,
            "status": c.status,
        }
        for c in session.execute(
            select(models.contacts)
            .where(models.contacts.c.organization_id == org_id)
            .order_by(models.contacts.c.name)
        )
    ]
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
            .where(models.deals.c.organization_id == org_id)
            .order_by(models.deals.c.id)
        )
    ]
    return data


def create_organization(session: Session, payload: dict, user: str | None = None) -> dict:
    now = _now()
    result: Any = session.execute(
        models.organizations.insert().values(
            name=payload["name"],
            website=payload.get("website"),
            industry=payload.get("industry"),
            notes=payload.get("notes"),
            created_by=user,
            updated_by=user,
            created_at=now,
            updated_at=now,
        )
    )
    session.flush()
    organization = get_organization(session, result.inserted_primary_key[0])
    if organization is None:
        raise LookupError("organization not found")
    return organization


def update_organization(
    session: Session, org_id: int, payload: dict, user: str | None = None
) -> dict | None:
    org = get_row(session, models.organizations, org_id)
    if org is None:
        return None
    fields = {
        k: v for k, v in payload.items() if v is not None or k in ("website", "industry", "notes")
    }
    fields["updated_at"] = _now()
    if user is not None:
        fields["updated_by"] = user
    session.execute(
        models.organizations.update().where(models.organizations.c.id == org_id).values(**fields)
    )
    session.flush()
    return get_organization(session, org_id)


def delete_preview_for(session: Session, org_id: int) -> dict:
    from .rules import delete_preview

    return delete_preview(session, organisation_id=org_id)


def delete_organization(session: Session, org_id: int) -> dict:
    """Delete an organization, keeping its contacts and deals but unlinking them."""
    org = get_row(session, models.organizations, org_id)
    if org is None:
        raise LookupError("organization not found")
    contacts = session.execute(
        select(models.contacts).where(models.contacts.c.organization_id == org_id)
    ).all()
    deals = session.execute(
        select(models.deals).where(models.deals.c.organization_id == org_id)
    ).all()
    for contact in contacts:
        session.execute(
            models.contacts.update()
            .where(models.contacts.c.id == contact.id)
            .values(organization_id=None, updated_at=rules.utcnow())
        )
    for deal in deals:
        session.execute(
            models.deals.update()
            .where(models.deals.c.id == deal.id)
            .values(organization_id=None, updated_at=rules.utcnow())
        )
    session.execute(models.organizations.delete().where(models.organizations.c.id == org_id))
    session.flush()
    return {
        "kept": ["contacts", "deals"],
        "deleted": ["organization"],
        "counts": {"kept": len(contacts) + len(deals), "deleted": 1},
    }
