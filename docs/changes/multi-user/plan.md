# Plan: sign-in, search and a user menu

## Files that change

- `backend/` — config, database, models, auth dependency, area modules, routes, migrations/startup
- `frontend/` — auth client, sign-in screen, top bar, user menu, search, theme handling
- `docs/specs/` — auth, problem, records, data-model, technical, shell-screens, out-of-scope (already updated)
- `render.yaml` — new
- `.env.example` — new keys

## Order of work

### Phase 1: database (done)

1. Add `created_by`/`updated_by` columns to organizations, contacts, deals, activities, stage_changes.
2. Switch SQLAlchemy engine to Postgres via `DATABASE_URL`, keep SQLite for tests.
3. Update seed and startup to create tables; add migration-on-start.
4. Add attribution to all area modules.

### Phase 2: sign-in

1. Add Supabase Auth client in frontend; sign-in screen.
2. Backend token verification dependency; protect all routes.
3. Global search box in top bar; search endpoint ignoring case.
4. User menu: theme (light/dark/system), sign out.
5. Attribution display on records and activities.

### Phase 3: deploy to Render

1. FastAPI serves built frontend; single web service.
2. `render.yaml` with migrations on start; Supabase settings in Render dashboard.
3. E2E/ui-check auth without Supabase; CI no secrets.

## Risks

- SQLite/Postgres dialect differences in case-insensitive search.
- Token verification without network in tests.
- Under-a-second unit tests on slower CI.

## Proof

- `npm run check` passes without Supabase settings.
- Signed-out pages show sign-in; API routes refuse.
- Records show who added them.
- Search finds org/contact/deal by partial name, any case.
- Theme choice remembered; System follows device.
- Built app runs locally against Supabase signed in.
