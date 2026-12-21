The project has not yet started.

## Kilo config

- Added `kilo.json` with permissions: edit, bash, read, glob and grep allowed for `backend/`, `frontend/`, `e2e/` and markdown, with everything else asking.
- Added the Playwright MCP server (`@playwright/mcp`, auto-approved via `playwright_*` permissions) with the default Chrome browser.
- Moved `docs/BRAND.md` into the `brand` skill (`.agents/skills/brand/SKILL.md`); `docs/BRAND.md` is gone and `AGENTS.md` no longer links to it.

## Build status

### Phase 1 — Foundations and data layer (done)

- Root `package.json` workspace, `backend/pyproject.toml` (uv), `backend/app/` (`db.py`, `models.py` as SQLAlchemy Core tables, `schemas.py`, `rules.py`, `seed.py`, `rows.py`), `backend/tests/test_rules.py`.
- Schema: organizations, contacts, deals, activities, stage_changes with foreign keys on, indexes on link columns and `follow_up_date`, startup schema creation, dates as plain `YYYY-MM-DD`, times UTC.
- `rules.py`: one `change_stage` (probability reset, stage-change record, close date on Won/Lost, main contact becomes Customer on Won, reopen keeps close date and status), late deal, hand-set probability, expected revenue.
- `seed.py`: fixed seed, 25 orgs / 80 contacts / 140 deals / 350 activities, won contacts are customers, covers every stage and status, late deals, hand probabilities, follow-ups due today/overdue/later.
- 10 pytest tests pass (schema idempotence, FK pragma, indexes, seed counts/coverage/repeatability, stage side effects, lost/reopen, hand probability, late rule).

### Phase 2 — API (done)

FastAPI app in `backend/app/main.py` with a lifespan that creates the schema; area modules `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`; `rows.py` (plain row objects) and `db.get_row`/`list_rows` (mutable rows for the Core layer). Endpoints: `/meta`, CRUD for organizations/contacts/deals, `POST /deals/{id}/move`, delete-preview and delete for all three, timelines for deals and contacts, activity create/update/delete/done, and one `/dashboard` call. 27 pytest tests pass.

### Phase 3 — App shell, screens and tables (done)

Frontend in `frontend/` (Vite + React + TypeScript): `src/api`, `src/lib/format.ts`, `src/hooks` (queries and activity-change), `src/components` (Shell, DataTable, Modal, Timeline, LogActivity, forms), `src/pages` (Dashboard, Pipeline, Deals, Contacts, Organizations and record pages), `src/styles`. Fontsource fonts bundled. 11 Vitest tests and 15 Playwright tests pass. Full `npm test` = 27 pytest + 11 Vitest + 22 Playwright, all green. The 20 e2e tests cover tables, contacts/deals lifecycle, pipeline columns/totals/drag persistence, the dashboard, a deal timeline, and a console-error check on every page. Pipeline's New deal buttons (header and per-column) open the deal form and save a deal into the chosen stage.

### Running

- One-time: `npm install` (root) and `cd backend && uv sync`.
- `npm run dev` starts the API on 8000 and the frontend on 5173 and opens the dashboard.
- `npm run seed` reseeds the sample data.
- `npm test` runs pytest, Vitest and Playwright (e2e starts its own servers on 8000/5173 with a temporary `e2e/test.db`).

### Chosen mockup

Mockup 1 (`docs/mockups/mockup-1-dashboard.html`) is the chosen dashboard design; mockup 2 is the pipeline reference.