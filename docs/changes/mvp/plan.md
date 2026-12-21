# Plan: the Accountable MVP

This plan turns `intent.md` (in this folder) and `docs/spec.md` into an order of work. It follows the spec's phases and uses its 13 concerns. It writes no code. If the spec and this plan disagree, the spec wins.

## 1. Files that change

**Created**

- Root: `package.json` (npm workspace root with `dev`, `test`, `seed` scripts and `concurrently`), `pyproject.toml`, `uv.lock` at the repo root, `.gitignore` entries for `data/`, `node_modules/`, `.venv/`.
- `frontend/`: Vite React TypeScript app with `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, and `src/` laid out as `api/` (the fetch client and types), `lib/` (formatting and small pure helpers), `hooks/` (data hooks per area), `components/` (shared table, dialogs, forms, log-activity box, funnel, charts, deal cards), `pages/` (dashboard, pipeline, deals, contacts, organizations, and the organization/contact/deal pages), and `styles/` (brand tokens as CSS variables plus CSS modules). No `domain/` or `store/` layer: server state lives in TanStack Query per area, and only the board's instant totals are computed in the client, from the same formula the backend uses.

  That is a sensible default for a five-screen app: one directory per thing the app actually has, and no abstraction until a second caller appears. Growth path: split `components/` into `ui/` (generic primitives) and `features/` (dashboard, pipeline, tables) when the shared components start carrying screen-specific logic.
- `backend/`: a flat `app/` package with `main.py` (startup, schema creation and the `/api` router), `db.py` (engine, session/connection and schema creation), `models.py` (SQLAlchemy Core table definitions), `schemas.py` (Pydantic request/response shapes), `rules.py` (stage changes, late deals and the delete rules with kept/deleted counts), `seed.py` (fixed-seed sample data), and one module per area: `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`. Each area module is the service for that area: it owns its queries and every business rule that touches it. Routes live in `main.py` and only call those modules, so a stage change has exactly one implementation.

  This flat layout is deliberate for the MVP: five area modules plus one rules module is small enough to read in one sitting, and it avoids a `domain/`/`services/`/`repositories/` stack before there is a second caller for any rule. The split that matters is area, not layer. `rules.py` stays separate only because the delete and stage rules are called from more than one area (deals, contacts, organizations and activities) and must stay consistent.

  Growth path, only when a real need appears: split the area modules into `api/` (HTTP shapes), `services/` (use cases) and `models/` (tables), or introduce repositories if querying needs to outlive the API. Do not add those directories now.
- `e2e/`: Playwright Test config, a fixture that starts the app on its own ports with a temporary database and a fixed "today", and specs for the dashboard, pipeline, tables and record pages.
- `docs/plan.md` (this file). `docs/mockups/` already holds the three mockups and their screenshots, with mockup 1 chosen.

**Modified**

- `docs/STATUS.md`: log each finished phase, and the chosen mockup.
- `kilo.json` / `.cursor/mcp.json` only if a permission or MCP setting turns out to block the work.

**Unchanged**

- `README.md` (the course's guide), `AGENTS.md`, `docs/intent.md`, `docs/TECH_STACK.md`, `docs/spec.md`, the brand skill, and the mockup files.

## 2. Order of work

The work runs in six phases. Each phase ends with the spec's success criteria or their unit tests passing, and `docs/STATUS.md` is updated before the next phase starts.

### Phase 1 — Foundations and data layer

1. Install Node 26 and uv, create the root `package.json` workspace and the frontend/backend project files, and run `npm install`.
2. Write the SQLite schema (organizations, contacts, deals, activities, stage_changes) with foreign keys on, indexes on link columns and `follow_up_date`, and startup schema creation.
3. Write `rules.py`: the stage-change rules (probability reset, stage-change record, close date on Won/Lost, contact becomes Customer on Won, reopen keeps close date and status), the late-deal rule, and the delete rules with their kept/deleted counts. One function owns every stage change.
4. Write `seed.py` with a fixed random seed: about 25 organizations, 80 contacts, 140 deals, 350 activities, from 15 months back or January 1 last year, covering every status and stage, late deals, hand-set probabilities, follow-ups due today/overdue/later, and wins across the period.
5. **Proof:** pytest schema and seed tests (counts, every status and stage, wins in every period) and rules tests for stage changes, reopen, late deals and deletes.

### Phase 2 — API (done)

- FastAPI app with a lifespan that creates the schema, `/meta`, and full CRUD for organizations, contacts and deals plus `POST /deals/{id}/move`, delete-preview and delete for all three, timelines for deals and contacts, activity create/update/delete/done, and one `/dashboard` call.
- Area modules `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`, each owning its queries and rules; `rows.py` holds plain row objects; `db.get_row`/`list_rows` return mutable rows so the Core layer can be updated.
- 27 pytest tests pass: meta, org detail counts, status filter, deal close-date sort with undated last, move changes stage/probability/logs, move to Won sets close date and makes the contact a customer, within-column position-only, hand probability survives edit but not move, Won create side effects, activity requires a deal, activity/timeline on deal and contact, follow-up done and snooze, delete keeps links and counts, dashboard figures and bad period 422, 404s, organization delete unlinks contacts and deals.

### Phase 3 — App shell, first screens and tables (done)

- Frontend Vite + React + TypeScript app: `api/` (fetch client and types), `lib/format.ts`, `hooks/queries.ts`, `hooks/useActivityChanged.ts`, `components/` (Shell sidebar, DataTable, Modal, Timeline, LogActivity, forms), `pages/` (Dashboard, Pipeline, Deals, Contacts, Organizations and three record pages), `styles/` (brand tokens plus app styles). Fonts via Fontsource; `/api` proxy and no-server banner in place.
- DataTable (TanStack Table v8) implements search, sort, counts, add, row edit/delete, the contacts status filter and delete confirmations with real counts.
- Dashboard and Pipeline built; Pipeline drag uses dnd-kit with keyboard and a DragOverlay.
- 11 Vitest tests (formatting and DataTable search/sort/empty) and 20 Playwright tests (list/search/open, status filter, create/delete deal, pipeline columns and totals, dashboard load, deal timeline, drag persistence, and a no-console-error check on every page).
- Full `npm test` passes: 27 pytest + 11 Vitest + 20 Playwright.

### Phase 4 — Pipeline board and deal movement

1. Build the pipeline board: six tinted columns, the summary panel with the stage split bar, per-column totals, search with the "Showing X of Y deals" line, and "See all in Deals".
2. Build dnd-kit drag and drop, including keyboard moves, the landing gap and the scroll-into-view behaviour.
3. Build `POST /deals/{id}/move` usage so the card moves at once, the totals update, and a failure puts the card back with a message. Reuse the single stage-change function.
4. Build the deal page: stage bar, "Mark won"/"Mark lost", facts, late badge, log-activity box and timeline.
5. **Proof:** Vitest for the board's instant totals using the backend formula; pytest for move rules (stage, position, probability reset, hand probability surviving an edit); Playwright for drag across columns and within a column, refresh persistence, totals changing on drop, and a late deal standing out.

### Phase 5 — Activities, follow-ups and dashboard

1. Build the log-activity box on the contact and deal pages (type, description, when, optional follow-up, save) and activity edit/delete.
2. Build the dashboard: greeting, Won period picker and tiles, the two charts, Open today tiles, the funnel, follow-ups with the range picker and snooze, and recent activity.
3. Wire the dashboard to one `/dashboard` call, with loading placeholders and empty states, and the won/lost confirmation messages.
4. **Proof:** pytest for timeline merging (including deal entries on the contact's timeline), follow-up due/snooze/done logic, and dashboard figures after a deal is marked won; Vitest for dashboard formatting; Playwright for logging an activity and follow-up, seeing it on the deal and contact, marking it done and snoozing it, and watching the dashboard update.

### Phase 6 — Quality pass and done

1. Run `npm test` (pytest, Vitest, Playwright) and fix every failure; check no console errors on any screen and every screen loads in under a second.
2. Apply accessibility checks: keyboard forms and dialogs, Escape closes dialogs, keyboard card moves, and contrast on small text.
3. Do the end-to-end pass in a real browser the way a salesperson would: every section and action, each screen checked by eye.
4. Update `docs/STATUS.md` with how to run the app and what is done.
5. **Proof:** the spec's §3.6 table for criteria 1–8, a screenshot of every screen, a console-error check on every page, and the human end-to-end pass with a clean console.

## 3. Risks

- **Seed realism versus speed.** About 140 deals and 350 activities must look alive but stay under a second per screen and keep fixed-seed repeatability. *Mitigation:* generate deterministically, keep rows compact, and measure load time in Phase 6.
- **Timezone and date bugs.** "Today", month boundaries and overdue follow-ups use the UK date; storing times in UTC can shift a day. *Mitigation:* plain date strings compared as dates, times in UTC, today computed server-side, and tests with a fixed date and a timezone behind UTC.
- **Delete and link rules.** Deleting must keep linked records but show "No organization"/"No contact", and confirmations must show exact counts. *Mitigation:* one rules module, deletes in one transaction, preview endpoint, and unit tests per delete row.
- **Stage-change side effects.** Won must set the close date, reset probability and make the main contact a Customer; Lost must not; reopening must keep the close date and status. *Mitigation:* one function owns stage changes, and all three entry points (board, page, form) call it.
- **Drag and drop.** Instant feedback with a background save that can fail, plus keyboard moves and column scrolling. *Mitigation:* dnd-kit, local optimistic totals from the same formula as the backend, rollback on failure, and Playwright cases for cross-column, same-column and keyboard moves.
- **Chart and funnel correctness.** Dashboard figures must match the data and change when a deal is won or a follow-up added. *Mitigation:* compute in one dashboard service, return ready-made expected revenue, days late and "set by hand", and test period edges and week cut-offs.
- **Offline fonts and brand.** Google Fonts would break the no-internet constraint. *Mitigation:* Fontsource packages, and contrast-checked shades for Cerulean and Raspberry small text.
- **Test isolation.** E2E must not touch the developer's database. *Mitigation:* separate ports, a temporary database file and a fixed "today" in the Playwright fixture.
- **Scope creep.** The out-of-scope list in the spec (no bulk actions, no pagination, no previous-period comparisons, no dark mode) is easy to drift into. *Mitigation:* treat the spec's §4 list as a hard boundary and log any addition in `docs/STATUS.md`.

## 4. Proof

### Unit tests

- **Backend (pytest):** schema creation and indexes; seed counts, every contact status, every deal stage, late deals, hand-set probabilities, follow-ups due today/overdue/later, and wins across every period; stage-change rules (probability reset, stage-change record, close date on Won/Lost, contact becomes Customer, reopen keeps close date and status); the late-deal rule; delete rules per row of the spec's delete table with exact kept/deleted counts; move rules (stage, position, probability reset, hand probability surviving an edit); activity validation (deal required, never both links, follow-up only when present); timeline merging including deal entries on the contact's timeline; dashboard period edges and week cut-offs, the follow-up range on a Sunday, won figures by close date, open figures as of today, the funnel, recent activity (10 newest) and follow-up ordering; API 422 field messages and 404 unknown ids.
- **Frontend (Vitest with Testing Library):** formatting helpers (dates, pounds, percentages, "Set by hand", late days); table search, sort, counts and the contacts status filter; form validation and disabled Save; board instant totals using the backend formula; dashboard empty states and follow-up grouping; no-server banner.

### End-to-end tests (Playwright Test, own ports, temporary database, fixed "today")

1. The app opens on the dashboard with sample data on every screen.
2. Add, search, sort, edit and delete on Organizations, Contacts and Deals, then refresh and restart; reset with the seed and check sample data returns.
3. Filter contacts by status and check linked records on each record's page.
4. Drag a deal to another column and within a column, refresh, and check stage, probability, position, the deals table and the board and column totals; check a late deal stands out and a deal added in a column starts there.
5. Log an activity and a follow-up, then see them in the deal and contact timelines (newest first) and the dashboard follow-ups; mark done and snooze.
6. Mark a deal won and check the dashboard figures, the close date, the probability and the contact's status.
7. A screenshot of every screen and a console-error check on every page.
8. The human end-to-end pass in a real browser, then the person's own check, both with no console errors.

`npm test` runs pytest, then Vitest, then Playwright, and fails if any of them fails.