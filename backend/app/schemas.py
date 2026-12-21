"""Pydantic shapes for the Accountable API."""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ContactStatus = Literal["lead", "qualified", "customer"]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
ActivityType = Literal["note", "call", "email"]


class OrgCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    website: str | None = None
    industry: str | None = None
    notes: str | None = None


class OrgUpdate(OrgCreate):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    website: str | None = None
    industry: str | None = None
    notes: str | None = None


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: ContactStatus = "lead"


class ContactUpdate(ContactCreate):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: int | None = None
    status: ContactStatus | None = None


class DealCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Stage = "new"
    value: int = Field(ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None
    position: int | None = None


class DealUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Stage | None = None
    value: int | None = Field(default=None, ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class MoveRequest(BaseModel):
    stage: Stage
    index: int = Field(ge=0)


class ActivityCreate(BaseModel):
    type: ActivityType = "note"
    description: str = Field(min_length=1)
    deal_id: int
    contact_id: int | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None


class ActivityUpdate(BaseModel):
    type: ActivityType | None = None
    description: str | None = Field(default=None, min_length=1)
    contact_id: int | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None


class Config(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class OrgOut(Config):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
    contact_count: int = 0
    open_deal_count: int = 0
    open_value: int = 0


class OrgDetail(OrgOut):
    contacts: list["ContactOut"] = []
    deals: list["DealOut"] = []


class ContactOut(Config):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    status: ContactStatus
    created_at: datetime
    updated_at: datetime


class ContactDetail(ContactOut):
    organization: dict | None = None
    deals: list["DealOut"] = []


class DealOut(Config):
    id: int
    name: str
    organization_id: int | None
    main_contact_id: int | None
    stage: Stage
    value: int
    probability: int
    close_date: date | None
    position: int
    created_at: datetime
    updated_at: datetime
    expected_revenue: int = 0
    days_late: int = 0
    is_late: bool = False
    set_by_hand: bool = False
    organization_name: str | None = None
    main_contact_name: str | None = None


class DealDetail(DealOut):
    activities: list["ActivityOut"] = []
    stage_changes: list["StageChangeOut"] = []


class ActivityOut(Config):
    id: int
    type: ActivityType
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    deal_id: int
    contact_id: int | None
    contact_name: str | None = None
    created_at: datetime
    updated_at: datetime


class StageChangeOut(Config):
    id: int
    deal_id: int
    from_stage: Stage
    to_stage: Stage
    changed_at: datetime


class TimelineEntry(Config):
    kind: Literal["activity", "stage_change"]
    activity: ActivityOut | None = None
    stage_change: StageChangeOut | None = None
    at: datetime


class DeletePreview(BaseModel):
    kept: list[str]
    deleted: list[str]
    counts: dict[str, int]


class MetaOut(BaseModel):
    stages: list[dict]
    today: date


class DashboardResponse(BaseModel):
    today: date
    won: dict
    open: dict
    funnel: list[dict]
    recent_activity: list[TimelineEntry]
    follow_ups: list[dict]
