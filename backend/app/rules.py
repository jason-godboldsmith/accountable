"""Business rules shared across Accountable areas.

Every stage change goes through :func:`change_stage`, so the board, the deal
page and the edit form all behave the same way.

The rules work on :mod:`app.rows` objects and take a tiny ``store`` protocol
with ``get_contact(id)`` and ``add_stage_change(...)``. The deals area module
implements that store on top of the database, so the rules stay free of SQL.
"""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Protocol

from sqlalchemy import select

from . import models, rows

STAGES: list[str] = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
USUAL_PROBABILITY: dict[str, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


class Store(Protocol):
    def get_contact(self, contact_id: int) -> rows.Contact | None: ...

    def add_stage_change(
        self,
        deal_id: int,
        from_stage: str,
        to_stage: str,
        when: datetime,
        changed_by: str | None = None,
    ) -> None: ...


def today() -> date:
    """Today in the UK timezone, decided on the server."""
    now = datetime.now(timezone.utc)
    try:
        from zoneinfo import ZoneInfo

        return now.astimezone(ZoneInfo("Europe/London")).date()
    except Exception:  # pragma: no cover - tzdata is normally present
        return now.date()


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def is_late(deal: rows.Deal, today_: date | None = None) -> bool:
    if deal.stage not in OPEN_STAGES or deal.close_date is None:
        return False
    return deal.close_date < (today_ or today())


def days_late(deal: rows.Deal, today_: date | None = None) -> int:
    close_date = deal.close_date
    if deal.stage not in OPEN_STAGES or close_date is None:
        return 0
    return ((today_ or today()) - close_date).days


def set_by_hand(deal: rows.Deal) -> bool:
    return deal.probability != USUAL_PROBABILITY.get(deal.stage, deal.probability)


def expected_revenue(deal: rows.Deal) -> int:
    return round(deal.value * deal.probability / 100)


def change_stage(
    store: Store,
    deal: rows.Deal,
    new_stage: str,
    *,
    when: datetime | None = None,
    changed_by: str | None = None,
) -> rows.Deal:
    """Move a deal to ``new_stage``, applying every side effect and logging it."""
    if new_stage not in STAGES:
        raise ValueError(f"Unknown stage: {new_stage}")
    old_stage = deal.stage
    if old_stage == new_stage:
        return deal

    at = when or utcnow()
    deal.stage = new_stage
    deal.probability = USUAL_PROBABILITY[new_stage]
    deal.updated_at = at

    deal_id = deal.id
    assert deal_id is not None
    store.add_stage_change(deal_id, old_stage, new_stage, at, changed_by=changed_by)

    if new_stage in ("won", "lost"):
        deal.close_date = at.date()

    if new_stage == "won":
        main_contact_id = deal.main_contact_id
        if main_contact_id is not None:
            contact = store.get_contact(main_contact_id)
            if contact is not None and contact.status != "customer":
                contact.status = "customer"
                contact.updated_at = at

    return deal


def reorder(stage_deals: list[rows.Deal], order: list[int]) -> None:
    """Set positions for the deals in one stage from a new ordering of deal ids."""
    by_id = {deal.id: deal for deal in stage_deals}
    for index, deal_id in enumerate(order):
        deal = by_id.get(deal_id)
        if deal is not None:
            deal.position = index


def delete_preview(
    session,
    *,
    organisation_id: int | None = None,
    contact_id: int | None = None,
    deal_id: int | None = None,
) -> dict:
    """Return what a delete would keep and remove, as counts, without deleting."""
    kept: list[str] = []
    deleted: list[str] = []
    if organisation_id is not None:
        if session.execute(
            select(models.contacts).where(models.contacts.c.organization_id == organisation_id)
        ).first():
            kept.append("contacts")
        if session.execute(
            select(models.deals).where(models.deals.c.organization_id == organisation_id)
        ).first():
            kept.append("deals")
        deleted.append("organization")
    elif contact_id is not None:
        if session.execute(
            select(models.deals).where(models.deals.c.main_contact_id == contact_id)
        ).first():
            kept.append("deals")
        if session.execute(
            select(models.activities).where(models.activities.c.contact_id == contact_id)
        ).first():
            deleted.append("activities")
        deleted.append("contact")
    elif deal_id is not None:
        if session.execute(
            select(models.activities).where(models.activities.c.deal_id == deal_id)
        ).first():
            deleted.append("activities")
        if session.execute(
            select(models.stage_changes).where(models.stage_changes.c.deal_id == deal_id)
        ).first():
            deleted.append("stage_changes")
        deleted.append("deal")
    else:
        raise ValueError("Nothing to delete")
    return {
        "kept": kept,
        "deleted": deleted,
        "counts": {"kept": len(kept), "deleted": len(deleted)},
    }
