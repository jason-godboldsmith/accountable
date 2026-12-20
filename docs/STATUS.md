The project has not yet started.

## Kilo config

- Added `kilo.json` with permissions: edit, bash, read, glob and grep allowed for `backend/`, `frontend/`, `e2e/` and markdown, with everything else asking.
- Added the Playwright MCP server (`@playwright/mcp`, auto-approved via `playwright_*` permissions) with the default Chrome browser.
- Moved `docs/BRAND.md` into the `brand` skill (`.agents/skills/brand/SKILL.md`); `docs/BRAND.md` is gone and `AGENTS.md` no longer links to it.