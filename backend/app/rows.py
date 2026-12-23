"""Plain row objects for Accountable, used by the rules and the tests.

The database itself is SQLAlchemy Core (see ``models.py``). These dataclasses
keep the rules free of query plumbing and let the tests build rows directly.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from typing import Optional


@dataclass
class Organization:
    id: Optional[int] = None
    name: str = ""
    website: Optional[str] = None
    industry: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


@dataclass
class Contact:
    id: Optional[int] = None
    name: str = ""
    email: Optional[str] = None
    phone: Optional[str] = None
    job_title: Optional[str] = None
    organization_id: Optional[int] = None
    status: str = "lead"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


@dataclass
class Deal:
    id: Optional[int] = None
    name: str = ""
    organization_id: Optional[int] = None
    main_contact_id: Optional[int] = None
    stage: str = "new"
    value: int = 0
    probability: int = 0
    close_date: Optional[date] = None
    position: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


@dataclass
class Activity:
    id: Optional[int] = None
    type: str = "note"
    description: str = ""
    occurred_at: Optional[datetime] = None
    follow_up_date: Optional[date] = None
    follow_up_done: bool = False
    deal_id: int = 0
    contact_id: Optional[int] = None
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


@dataclass
class StageChange:
    id: Optional[int] = None
    deal_id: int = 0
    from_stage: str = ""
    to_stage: str = ""
    changed_at: Optional[datetime] = None


def deal_from_row(row) -> Deal:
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
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def contact_from_row(row) -> Contact:
    return Contact(
        id=row.id,
        name=row.name,
        email=row.email,
        phone=row.phone,
        job_title=row.job_title,
        organization_id=row.organization_id,
        status=row.status,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def organization_from_row(row) -> Organization:
    return Organization(
        id=row.id,
        name=row.name,
        website=row.website,
        industry=row.industry,
        notes=row.notes,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )
