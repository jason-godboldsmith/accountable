"""Service for the dashboard: every figure in one place, all from the database."""

from __future__ import annotations

from calendar import monthrange
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models, rules, rows


LONDON = ZoneInfo("Europe/London")
PERIODS = ["qtd", "ytd", "last_quarter", "last_year"]
FOLLOW_UP_RANGES = ["week", "month", "quarter"]


def _now() -> datetime:
    return rules.utcnow()


def _uk_today() -> date:
    return datetime.now(LONDON).date()


def period_bounds(period: str, today_: date) -> tuple[date, date]:
    if period == "qtd":
        start = today_.replace(day=1)
        # First day of the current quarter
        q = (today_.month - 1) // 3
        start = date(today_.year, q * 3 + 1, 1)
        return start, today_
    if period == "ytd":
        return date(today_.year, 1, 1), today_
    if period == "last_quarter":
        q_end_month = ((today_.month - 1) // 3) * 3
        q_end = date(today_.year, q_end_month, 1) - timedelta(days=1)
        start = date(q_end.year, ((q_end.month - 1) // 3) * 3 + 1, 1)
        return start, q_end
    if period == "last_year":
        return date(today_.year - 1, 1, 1), date(today_.year - 1, 12, 31)
    raise ValueError(f"Unknown period: {period}")


def _won_figures(session: Session, start: date, end: date) -> dict:
    won = session.execute(
        select(models.deals).where(
            models.deals.c.stage == "won",
            models.deals.c.close_date.between(start, end),
        )
    ).all()
    lost = session.execute(
        select(models.deals).where(
            models.deals.c.stage == "lost",
            models.deals.c.close_date.between(start, end),
        )
    ).all()
    revenue = sum(d.value for d in won)
    decided = len(won) + len(lost)
    return {
        "revenue_won": revenue,
        "deals_won": len(won),
        "deals_lost": len(lost),
        "win_rate": round(len(won) / decided * 100) if decided else None,
        "start": start.isoformat(),
        "end": end.isoformat(),
    }


def _weekly_points(start: date, end: date, per_day: dict[date, int]) -> list[dict]:
    """One point per week (Monday start), cut to the period edges."""
    points = []
    current = start - timedelta(days=start.weekday())
    while current <= end:
        week_end = min(current + timedelta(days=6), end)
        total = sum(value for day, value in per_day.items() if current <= day <= week_end)
        points.append({"week_start": current.isoformat(), "value": total})
        current += timedelta(days=7)
    return points


def _monthly_points(start: date, end: date, per_day: dict[date, int]) -> list[dict]:
    points = []
    current = date(start.year, start.month, 1)
    while current <= end:
        month_end = date(current.year, current.month, monthrange(current.year, current.month)[1])
        month_end = min(month_end, end)
        total = sum(value for day, value in per_day.items() if current <= day <= month_end)
        points.append({"month": current.isoformat(), "value": total})
        if current.month == 12:
            current = date(current.year + 1, 1, 1)
        else:
            current = date(current.year, current.month + 1, 1)
    return points


def _won_chart_data(session: Session, start: date, end: date, period: str) -> dict:
    rows_ = session.execute(
        select(models.deals.c.close_date, models.deals.c.value).where(
            models.deals.c.stage == "won",
            models.deals.c.close_date.between(start, end),
        )
    ).all()
    per_day: dict[date, int] = {}
    for close_date, value in rows_:
        per_day[close_date] = per_day.get(close_date, 0) + value
    if period in ("qtd", "last_quarter"):
        return {"type": "line", "points": _weekly_points(start, end, per_day)}
    return {"type": "bar", "points": _monthly_points(start, end, per_day)}


def _open_figures(session: Session, today_: date) -> dict:
    deals = session.execute(
        select(models.deals).where(models.deals.c.stage.in_(rules.OPEN_STAGES))
    ).all()
    value = sum(d.value for d in deals)
    # Expected revenue uses each deal's actual probability (set by hand or stage).
    expected = sum(round(d.value * d.probability / 100) for d in deals)
    late = [d for d in deals if rules.is_late(rows.deal_from_row(d), today_)]
    return {
        "open_pipeline": value,
        "open_deal_count": len(deals),
        "expected_revenue": expected,
        "late_count": len(late),
    }


def _funnel(session: Session, today_: date) -> list[dict]:
    deals = session.execute(
        select(models.deals).where(models.deals.c.stage.in_(rules.OPEN_STAGES))
    ).all()
    by_stage: dict[str, list] = {stage: [] for stage in rules.OPEN_STAGES}
    for deal in deals:
        by_stage[deal.stage].append(deal)
    max_value = max((sum(d.value for d in by_stage[s]) for s in rules.OPEN_STAGES), default=0)
    result = []
    for stage in rules.OPEN_STAGES:
        stage_deals = by_stage[stage]
        stage_value = sum(d.value for d in stage_deals)
        result.append(
            {
                "stage": stage,
                "count": len(stage_deals),
                "usual_probability": rules.USUAL_PROBABILITY[stage],
                "value": stage_value,
                "expected_revenue": sum(round(d.value * d.probability / 100) for d in stage_deals),
                "share": (stage_value / max_value) if max_value else 0,
            }
        )
    return result


def _recent_activity(session: Session, limit: int = 10) -> list[dict]:
    activities = session.execute(
        select(models.activities).order_by(models.activities.c.occurred_at.desc()).limit(limit)
    ).all()
    changes = session.execute(
        select(models.stage_changes).order_by(models.stage_changes.c.changed_at.desc()).limit(limit)
    ).all()
    entries: list[dict] = [
        {
            "kind": "activity",
            "at": a.occurred_at,
            "activity": {
                "id": a.id,
                "type": a.type,
                "description": a.description,
                "deal_id": a.deal_id,
                "contact_id": a.contact_id,
            },
        }
        for a in activities
    ] + [
        {
            "kind": "stage_change",
            "at": s.changed_at,
            "stage_change": {
                "id": s.id,
                "deal_id": s.deal_id,
                "from_stage": s.from_stage,
                "to_stage": s.to_stage,
            },
        }
        for s in changes
    ]
    return sorted(entries, key=lambda e: e["at"], reverse=True)[:limit]


def _follow_ups(session: Session, today_: date, range_: str) -> list[dict]:
    if range_ == "week":
        end = today_ + timedelta(days=(6 - today_.weekday()))
    elif range_ == "month":
        end = date(today_.year, today_.month, monthrange(today_.year, today_.month)[1])
    else:
        q_end_month = ((today_.month - 1) // 3) * 3 + 3
        end = date(today_.year, q_end_month, 1) - timedelta(days=1)

    activities = session.execute(
        select(models.activities)
        .where(
            models.activities.c.follow_up_date.isnot(None),
            models.activities.c.follow_up_done.is_(False),
            models.activities.c.follow_up_date <= end,
        )
        .order_by(models.activities.c.follow_up_date)
    ).all()
    deals = {
        row.id: row.name for row in session.execute(select(models.deals.c.id, models.deals.c.name))
    }
    contacts = {
        row.id: row.name
        for row in session.execute(select(models.contacts.c.id, models.contacts.c.name))
    }
    result = []
    for activity in activities:
        days = (activity.follow_up_date - today_).days
        result.append(
            {
                "id": activity.id,
                "description": activity.description,
                "follow_up_date": activity.follow_up_date.isoformat(),
                "days": days,
                "overdue": days < 0,
                "today": days == 0,
                "deal_id": activity.deal_id,
                "deal_name": deals.get(activity.deal_id),
                "contact_id": activity.contact_id,
                "contact_name": contacts.get(activity.contact_id) if activity.contact_id else None,
            }
        )
    return result


def dashboard(session: Session, period: str = "qtd", follow_ups: str = "week") -> dict:
    if period not in PERIODS:
        raise ValueError(f"Unknown period: {period}")
    if follow_ups not in FOLLOW_UP_RANGES:
        raise ValueError(f"Unknown follow-up range: {follow_ups}")

    today_ = _uk_today()
    start, end = period_bounds(period, today_)
    won = _won_figures(session, start, end)
    chart = _won_chart_data(session, start, end, period)
    open_ = _open_figures(session, today_)
    funnel = _funnel(session, today_)
    recent = _recent_activity(session)
    follow_up_list = _follow_ups(session, today_, follow_ups)

    return {
        "today": today_.isoformat(),
        "period": period,
        "period_start": start.isoformat(),
        "period_end": end.isoformat(),
        "won": won,
        "won_chart": chart,
        "open": open_,
        "funnel": funnel,
        "recent_activity": recent,
        "follow_ups": follow_up_list,
    }
