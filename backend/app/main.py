"""FastAPI application and routes for Accountable."""

from __future__ import annotations

from contextlib import asynccontextmanager

from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session, sessionmaker

from . import activities as activities_service
from . import contacts as contacts_service
from . import dashboard as dashboard_service
from . import deals as deals_service
from . import models
from . import organizations as organizations_service
from . import schemas
from .db import create_schema, make_engine, get_row
from .rules import STAGES, USUAL_PROBABILITY, today

engine = make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_session():
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


@asynccontextmanager
async def _lifespan(_app):
    create_schema()
    yield


app = FastAPI(title="Accountable", lifespan=_lifespan)


def _not_found(message: str = "Not found"):
    raise HTTPException(status_code=404, detail=message)


def _handle_lookup(error: LookupError):
    raise HTTPException(status_code=404, detail=str(error))


def _handle_validation(error: ValueError):
    raise HTTPException(status_code=422, detail=str(error))


@app.get("/api/meta")
def meta():
    return {
        "stages": [{"stage": stage, "probability": USUAL_PROBABILITY[stage]} for stage in STAGES],
        "today": today().isoformat(),
    }


@app.get("/api/organizations")
def list_organizations(session: Session = Depends(get_session)):
    return organizations_service.list_organizations(session)


@app.get("/api/organizations/{org_id}")
def get_organization(org_id: int, session: Session = Depends(get_session)):
    data = organizations_service.get_organization(session, org_id)
    if data is None:
        _not_found("Organization not found")
    return data


@app.post("/api/organizations", status_code=201)
def create_organization(payload: schemas.OrgCreate, session: Session = Depends(get_session)):
    return organizations_service.create_organization(
        session, payload.model_dump(exclude_unset=True)
    )


@app.patch("/api/organizations/{org_id}")
def update_organization(
    org_id: int, payload: schemas.OrgUpdate, session: Session = Depends(get_session)
):
    data = organizations_service.update_organization(
        session, org_id, payload.model_dump(exclude_unset=True)
    )
    if data is None:
        _not_found("Organization not found")
    return data


@app.get("/api/organizations/{org_id}/delete-preview")
def organization_delete_preview(org_id: int, session: Session = Depends(get_session)):
    return organizations_service.delete_preview_for(session, org_id)


@app.delete("/api/organizations/{org_id}")
def delete_organization(org_id: int, session: Session = Depends(get_session)):
    try:
        return organizations_service.delete_organization(session, org_id)
    except LookupError as error:
        _handle_lookup(error)


@app.get("/api/contacts")
def list_contacts(
    status: str | None = Query(default=None),
    session: Session = Depends(get_session),
):
    return contacts_service.list_contacts(session, status=status)


@app.get("/api/contacts/{contact_id}")
def get_contact(contact_id: int, session: Session = Depends(get_session)):
    data = contacts_service.get_contact(session, contact_id)
    if data is None:
        _not_found("Contact not found")
    return data


@app.post("/api/contacts", status_code=201)
def create_contact(payload: schemas.ContactCreate, session: Session = Depends(get_session)):
    return contacts_service.create_contact(session, payload.model_dump(exclude_unset=True))


@app.patch("/api/contacts/{contact_id}")
def update_contact(
    contact_id: int, payload: schemas.ContactUpdate, session: Session = Depends(get_session)
):
    data = contacts_service.update_contact(
        session, contact_id, payload.model_dump(exclude_unset=True)
    )
    if data is None:
        _not_found("Contact not found")
    return data


@app.get("/api/contacts/{contact_id}/delete-preview")
def contact_delete_preview(contact_id: int, session: Session = Depends(get_session)):
    return contacts_service.delete_preview_for(session, contact_id)


@app.delete("/api/contacts/{contact_id}")
def delete_contact(contact_id: int, session: Session = Depends(get_session)):
    try:
        return contacts_service.delete_contact(session, contact_id)
    except LookupError as error:
        _handle_lookup(error)


@app.get("/api/deals")
def list_deals(stage: str | None = Query(default=None), session: Session = Depends(get_session)):
    return deals_service.list_deals(session, stage=stage)


@app.get("/api/deals/{deal_id}")
def get_deal(deal_id: int, session: Session = Depends(get_session)):
    data = deals_service.get_deal(session, deal_id)
    if data is None:
        _not_found("Deal not found")
    return data


@app.post("/api/deals", status_code=201)
def create_deal(payload: schemas.DealCreate, session: Session = Depends(get_session)):
    return deals_service.create_deal(session, payload.model_dump(exclude_unset=True))


@app.patch("/api/deals/{deal_id}")
def update_deal(deal_id: int, payload: schemas.DealUpdate, session: Session = Depends(get_session)):
    data = deals_service.update_deal(session, deal_id, payload.model_dump(exclude_unset=True))
    if data is None:
        _not_found("Deal not found")
    return data


@app.post("/api/deals/{deal_id}/move")
def move_deal(deal_id: int, payload: schemas.MoveRequest, session: Session = Depends(get_session)):
    try:
        return deals_service.move_deal(session, deal_id, payload.stage, payload.index)
    except LookupError as error:
        _handle_lookup(error)
    except ValueError as error:
        _handle_validation(error)


@app.get("/api/deals/{deal_id}/delete-preview")
def deal_delete_preview(deal_id: int, session: Session = Depends(get_session)):
    return deals_service.delete_preview_for(session, deal_id)


@app.delete("/api/deals/{deal_id}")
def delete_deal(deal_id: int, session: Session = Depends(get_session)):
    try:
        return deals_service.delete_deal(session, deal_id)
    except LookupError as error:
        _handle_lookup(error)


@app.get("/api/deals/{deal_id}/timeline")
def deal_timeline(deal_id: int, session: Session = Depends(get_session)):
    if get_row(session, models.deals, deal_id) is None:
        _not_found("Deal not found")
    return activities_service.timeline_for_deal(session, deal_id)


@app.get("/api/contacts/{contact_id}/timeline")
def contact_timeline(contact_id: int, session: Session = Depends(get_session)):
    if get_row(session, models.contacts, contact_id) is None:
        _not_found("Contact not found")
    return activities_service.timeline_for_contact(session, contact_id)


@app.post("/api/activities", status_code=201)
def create_activity(payload: schemas.ActivityCreate, session: Session = Depends(get_session)):
    try:
        return activities_service.create_activity(session, payload.model_dump(exclude_unset=True))
    except ValueError as error:
        _handle_validation(error)


@app.patch("/api/activities/{activity_id}")
def update_activity(
    activity_id: int, payload: schemas.ActivityUpdate, session: Session = Depends(get_session)
):
    data = activities_service.update_activity(
        session, activity_id, payload.model_dump(exclude_unset=True)
    )
    if data is None:
        _not_found("Activity not found")
    return data


@app.post("/api/activities/{activity_id}/done")
def mark_activity_done(activity_id: int, payload: dict, session: Session = Depends(get_session)):
    data = activities_service.set_follow_up_done(
        session, activity_id, bool(payload.get("done", True))
    )
    if data is None:
        _not_found("Activity not found")
    return data


@app.delete("/api/activities/{activity_id}")
def delete_activity(activity_id: int, session: Session = Depends(get_session)):
    try:
        return activities_service.delete_activity(session, activity_id)
    except LookupError as error:
        _handle_lookup(error)


@app.get("/api/dashboard")
def get_dashboard(
    period: str = Query(default="qtd"),
    follow_ups: str = Query(default="week"),
    session: Session = Depends(get_session),
):
    try:
        return dashboard_service.dashboard(session, period=period, follow_ups=follow_ups)
    except ValueError as error:
        _handle_validation(error)


DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if DIST.exists():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="static")
