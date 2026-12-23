# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read in this order:

1. `docs/spec.md`: what Accountable is and what it does today (short summary + index). This is the first thing to read, and the reference for any change.
2. The area files in `docs/specs/` that the current change touches (see the index in `docs/spec.md`). Read only those, not every area file.
3. The current change's folder: `docs/changes/<branch name>/`. Each change keeps its own `intent.md` (what that change is for) and `plan.md` (the order of work). Only the current change's folder gets read; other change folders are history.
4. `docs/STANDARDS.md`: the standards the product is held to.
5. `docs/TECH_STACK.md`: the stack.
6. `docs/STATUS.md`: what's done so far, and how to run the app.

Update `docs/STATUS.md` when you finish a piece of work.

## Rules for changes

- Every change gets its own folder `docs/changes/<branch name>/` containing an `intent.md` and a `plan.md`. The branch name is the folder name.
- When working a change, read only that change's folder plus `docs/spec.md`. Do not read other change folders; they are the record of past work, not context for the current one.
- `docs/spec.md` describes the whole product as it stands. It is the authority for what the product does. A change's `intent.md` describes what that change should add or alter; if it and `docs/spec.md` disagree, the change must be reconciled with `docs/spec.md` rather than the other way round.
- When a change affects an area, keep the matching file in `docs/specs/` up to date in the same change.

## Quality checks

- `npm run check` — Prettier + ESLint (frontend), ruff format + ruff check (backend), cyclomatic complexity ≤ 15 (ESLint `complexity`, ruff `C901`), tsc (frontend) + ty (backend), gitleaks (allowing the git-ignored `.env`), and the full test suite including end-to-end tests. Fails if any of them fails.
- `npm run check:quick` — the same checks without the end-to-end tests.
- `npm run format` — fixes formatting (Prettier `--write` + ruff format).
- At Deploy, follow `docs/IMPROVE.md`: after the review fixes and before the merge, improve the harness.

