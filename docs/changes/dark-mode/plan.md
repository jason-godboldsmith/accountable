# Plan: dark mode

## Files that change

- `frontend/src/styles/tokens.css` — add dark-mode token overrides (page, panel, ink, muted, line, tint, sidebar-in-dark, lightened text variants) under a theme selector, keeping all light values untouched.
- `frontend/src/styles/app.css` — replace the remaining hardcoded colors (`.banner` background `#fbe3e9`, `#fff` on `.btn.danger`/pills) with tokens so they follow the mode; no scattered color overrides.
- `frontend/src/main.tsx` — apply the stored theme to the document root before React renders (avoid a flash), defaulting to light.
- `frontend/src/components/Shell.tsx` — add the light/dark toggle in the sidebar, keyboard and screen-reader accessible, with an accessible label.
- `frontend/src/lib/theme.ts` (new) — read/write the preference in `localStorage`, expose the current mode and a toggle; default light.
- `frontend/src/pages/Dashboard.tsx` — replace hardcoded chart colors (`#e4ebed`, `#05775a`, `#073b4c`) with CSS-variable references so charts follow the mode.
- `e2e/tests/dark-mode.spec.ts` (new) — end-to-end test proving the toggle works and is remembered after reload.
- `docs/changes/dark-mode/` — screenshots of the dashboard and pipeline in both modes (deliverable, not code).
- `docs/spec.md` — already updated to describe dark mode.

No changes to `package.json` (no new dependencies; `localStorage`, CSS variables and the existing stack cover it).

## Order of work

Phase 1 — Tokens: add dark-mode values to `tokens.css` as overrides on a theme attribute, leaving every light value unchanged.

Phase 2 — Theme state: create `lib/theme.ts` (read `localStorage`, default light, toggle, persist) and wire it into `main.tsx` to set the theme attribute on `<html>` before render.

Phase 3 — Toggle UI: add the toggle to `Shell.tsx` with keyboard and screen-reader support.

Phase 4 — Tokenize leftovers: move hardcoded colors in `app.css` (banner, danger button, pills) onto tokens so they follow the mode.

Phase 5 — Charts: update `Dashboard.tsx` chart colors to CSS variables.

Phase 6 — Verify light mode is unchanged (screenshots / visual check against the current app).

Phase 7 — End-to-end test: `e2e/tests/dark-mode.spec.ts` (toggle, reload, remembered).

Phase 8 — Screenshots: save dashboard and pipeline in both modes under `docs/changes/dark-mode/`.

Phase 9 — Run `npm run check`.

## Risks

- Light mode must look exactly as today: any edit to light token values breaks the constraint. Mitigation: only add dark overrides; never edit existing light values; verify with screenshots.
- Contrast: dark text variants must meet the spec's contrast rules. Mitigation: check each dark text color against its dark surface; adjust lightened variants as needed.
- Charts use hardcoded hex colors that won't follow the mode unless wired. Mitigation: switch to CSS variables (Phase 5).
- Flash of the wrong theme on first paint. Mitigation: set the theme attribute in `index.html`/`main.tsx` before React renders.
- Hardcoded colors elsewhere (banner, pills, danger button) could stay light-only. Mitigation: tokenize them in Phase 4.
- Coverage: new unit/e2e tests must keep coverage at or above 80%.
- No new dependencies: must be done with `localStorage` and CSS variables; Sonner/Radix theming handled via tokens.

## Proof

Unit tests:
- `lib/theme.ts`: default is light when nothing is stored; returns the stored value when present; toggle persists the new value; invalid stored value falls back to light.
- Shell toggle: renders with an accessible label and reflects the current mode.

End-to-end tests:
- A new test in `e2e/tests/dark-mode.spec.ts`: toggle to dark, assert the dark theme is applied, reload, assert it is still dark; toggle back to light, reload, assert it is light.
- All existing e2e tests (22) still pass in light mode (light mode unchanged).
- `npm run check` passes (format, lint, typecheck, gitleaks, coverage ≥ 80%, all e2e tests).