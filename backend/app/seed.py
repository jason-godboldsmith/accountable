"""Fixed-seed sample data for Accountable.

Generated from a fixed seed so the same day always gives the same data, and so
tests can rely on it. Dates count back from "today" in the UK timezone.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from typing import cast

from sqlalchemy import delete

from . import models
from .db import create_schema, engine, inserted_id
from .rules import USUAL_PROBABILITY, today

FIRST_NAME = [
    "Alice",
    "Ben",
    "Chloe",
    "Dan",
    "Ella",
    "Finn",
    "Grace",
    "Harry",
    "Isla",
    "Jack",
    "Kira",
    "Liam",
    "Mia",
    "Noah",
    "Olivia",
    "Patrick",
    "Rose",
    "Sam",
    "Tessa",
    "Umar",
    "Vera",
    "Will",
    "Ximena",
    "Yusuf",
    "Zoe",
]
LAST_NAME = [
    "Auckland",
    "Barnes",
    "Cole",
    "Doyle",
    "Ellery",
    "Farrier",
    "Gale",
    "Holt",
    "Irwin",
    "Jayson",
    "Kettering",
    "Lovell",
    "Merrick",
    "Naylor",
    "Orwin",
    "Parker",
    "Quill",
    "Rusk",
    "Sibley",
    "Tucker",
    "Underhill",
    "Vane",
    "Weller",
    "Yaxley",
    "Ashcombe",
]
INDUSTRIES = [
    "Manufacturing",
    "Professional services",
    "Retail",
    "Construction",
    "Healthcare",
    "Technology",
    "Hospitality",
    "Logistics",
    "Education",
    "Finance",
]
ORG_NAMES = [
    "Kiln Monitoring",
    "Harrowdown School",
    "Ridley & Co",
    "Ashcombe Homes",
    "Wrenfield Ltd",
    "Bracken Trust",
    "Carrow Court",
    "Elmley Farm",
    "Fenmoor",
    "Garthpool",
    "Hollin Group",
    "Irthing",
    "Kelvinside",
    "Lowdham",
    "Marlow House",
    "Newton",
    "Orchard",
    "Panton",
    "Quidham",
    "Rushford",
    "Salthouse",
    "Tilbury",
    "Vernon",
    "Walton",
    "Ashdown",
]
ACTIVITY_VERB = {"note": "Left a note", "call": "Made a call", "email": "Sent an email"}
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]


def _dt(day: date, hour: int = 9, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute))


def _build(today_: date) -> dict:
    """Build the in-memory sample data, counting back from ``today_``."""
    orgs = [
        {
            "name": name,
            "website": f"https://{name.lower().replace(' & ', '-').replace(' ', '').replace('.', '')}.example"
            if index % 3
            else None,
            "industry": INDUSTRIES[index % len(INDUSTRIES)],
            "notes": "Sample organization." if index % 5 == 0 else None,
        }
        for index, name in enumerate(ORG_NAMES)
    ]

    contacts = []
    for i in range(80):
        contacts.append(
            {
                "name": f"{FIRST_NAME[i % len(FIRST_NAME)]} {LAST_NAME[(i * 3) % len(LAST_NAME)]}",
                "email": f"person{i + 1}@example.com",
                "phone": f"07700 900 {100 + i:04d}" if i % 4 else None,
                "job_title": ["Director", "Manager", "Owner", "Head of Sales"][i % 4],
                "organization_index": None if i < 6 else (i % 7) + 1,
                "status": ["lead", "qualified", "customer"][i % 3],
            }
        )
    # Some people at every status, and a few customers on won deals.

    deals = []
    for i in range(140):
        if i < 52:
            stage = "won"
            close = today_ - timedelta(days=10 + (i * 7) % 340)
        elif i < 84:
            stage = "lost"
            close = today_ - timedelta(days=20 + (i * 11) % 300)
        else:
            stage = OPEN_STAGES[i % 4]
            close = (
                today_ - timedelta(days=1 + i % 40) if i < 124 else today_ + timedelta(days=200 + i)
            )
        probability = USUAL_PROBABILITY[stage]
        if i % 23 == 0 and stage in OPEN_STAGES:
            probability = min(100, probability + 15)
        deals.append(
            {
                "name": f"{orgs[i % len(orgs)]['name']} "
                f"{['renewal', 'expansion', 'refit', 'upgrade', 'service'][i % 5]}",
                "organization_index": (i % len(orgs)) + 1,
                "main_contact_index": (i % 80) + 1 if i % 13 else None,
                "stage": stage,
                "value": 5000 + ((i * 7919) % 95000),
                "probability": probability,
                "close_date": close,
                "created_at": _dt(close - timedelta(days=30 + i % 60), 9),
            }
        )

    # Stage history, newest moves last, so timelines and recent activity show moves.
    stage_changes = []
    for index, deal in enumerate(deals):
        if deal["stage"] == "won":
            path = ["new", "qualified", "proposal", "negotiation", "won"]
        elif deal["stage"] == "lost":
            path = ["new", "qualified", "lost"]
        else:
            stage = cast(str, deal["stage"])
            path = OPEN_STAGES[: OPEN_STAGES.index(stage) + 1]
        for previous, new in zip(path, path[1:]):
            stage_changes.append(
                {
                    "deal_index": index,
                    "from_stage": previous,
                    "to_stage": new,
                    "changed_at": cast(datetime, deal["created_at"])
                    + timedelta(days=3 + index % 20),
                }
            )

    activities = []
    for i in range(350):
        kind = ["note", "call", "email"][i % 3]
        when = today_ - timedelta(days=i % 400)
        follow_up = None
        done = False
        if i % 17 == 0:
            follow_up = today_ - timedelta(days=1 + i % 30)
        elif i % 19 == 0:
            follow_up = today_ + timedelta(days=1 + i % 60)
        elif i % 23 == 0:
            follow_up = today_
            done = i % 2 == 0
        activities.append(
            {
                "type": kind,
                "description": f"{ACTIVITY_VERB[kind]} about the project",
                "deal_index": (i % 140) + 1,
                "contact_index": (i % 80) + 1 if i % 3 else None,
                "occurred_at": _dt(when, 9 + i % 8, (i * 7) % 60),
                "follow_up_date": follow_up,
                "follow_up_done": done,
            }
        )

    return {
        "orgs": orgs,
        "contacts": contacts,
        "deals": deals,
        "stage_changes": stage_changes,
        "activities": activities,
    }


def seed(engine_=None) -> None:
    """Wipe the database and refill it with fresh sample data."""
    target = engine_ or engine
    create_schema(target)
    data = _build(today())

    with target.begin() as connection:
        for table in (
            models.stage_changes,
            models.activities,
            models.deals,
            models.contacts,
            models.organizations,
        ):
            connection.execute(delete(table))

        now = _dt(today(), 8)
        org_ids = [
            inserted_id(
                connection.execute(
                    models.organizations.insert().values(
                        name=org["name"],
                        website=org["website"],
                        industry=org["industry"],
                        notes=org["notes"],
                        created_at=now,
                        updated_at=now,
                    )
                )
            )
            for org in data["orgs"]
        ]

        contact_ids = [
            inserted_id(
                connection.execute(
                    models.contacts.insert().values(
                        name=contact["name"],
                        email=contact["email"],
                        phone=contact["phone"],
                        job_title=contact["job_title"],
                        organization_id=org_ids[contact["organization_index"] - 1]
                        if contact["organization_index"]
                        else None,
                        status=contact["status"],
                        created_at=now,
                        updated_at=now,
                    )
                )
            )
            for contact in data["contacts"]
        ]

        deal_ids = []
        for index, deal in enumerate(data["deals"]):
            deal_ids.append(
                inserted_id(
                    connection.execute(
                        models.deals.insert().values(
                            name=deal["name"],
                            organization_id=org_ids[deal["organization_index"] - 1],
                            main_contact_id=contact_ids[deal["main_contact_index"] - 1]
                            if deal["main_contact_index"]
                            else None,
                            stage=deal["stage"],
                            value=deal["value"],
                            probability=deal["probability"],
                            close_date=deal["close_date"],
                            position=index,
                            created_at=deal["created_at"],
                            updated_at=deal["created_at"],
                        )
                    )
                )
            )

        # A won deal's main contact is a customer.
        customer_ids = {
            contact_ids[deal["main_contact_index"] - 1]
            for deal in data["deals"]
            if deal["stage"] == "won" and deal["main_contact_index"]
        }
        for contact_id in customer_ids:
            connection.execute(
                models.contacts.update()
                .where(models.contacts.c.id == contact_id)
                .values(status="customer")
            )

        for change in data["stage_changes"]:
            connection.execute(
                models.stage_changes.insert().values(
                    deal_id=deal_ids[change["deal_index"]],
                    from_stage=change["from_stage"],
                    to_stage=change["to_stage"],
                    changed_at=change["changed_at"],
                )
            )

        for activity in data["activities"]:
            connection.execute(
                models.activities.insert().values(
                    type=activity["type"],
                    description=activity["description"],
                    occurred_at=activity["occurred_at"],
                    follow_up_date=activity["follow_up_date"],
                    follow_up_done=activity["follow_up_done"],
                    deal_id=deal_ids[activity["deal_index"] - 1],
                    contact_id=contact_ids[activity["contact_index"] - 1]
                    if activity["contact_index"]
                    else None,
                    created_at=activity["occurred_at"],
                    updated_at=activity["occurred_at"],
                )
            )


if __name__ == "__main__":
    seed()
    print("Seeded the database with sample data.")
