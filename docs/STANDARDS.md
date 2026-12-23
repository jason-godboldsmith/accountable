# Coding Standards (Python & TypeScript)

## General Rules for the Agent
- **Minimal diffs:** Change only what is required for the task. Do not refactor unrelated code or reformat untouched files.
- **No dead code or secrets:** Never commit API keys, tokens, `.env` files, commented-out code blocks, or unused imports.
- **Ask before breaking changes:** Confirm before modifying public API contracts, database schemas, or infrastructure configs.
- **Verify before finishing:** Run the relevant linter, type-checker, and targeted tests after making changes. Report exact command outputs if anything fails.

## Python Standards
- **Tooling:** Use `uv` for dependency management, `ruff` for linting/formatting, `mypy` (or `pyright`) for type checking, and `pytest` for testing.
- **Typing:** Require explicit type hints on all function signatures and return types. Avoid `Any` unless interfacing with untyped external libraries (and comment why). Use `X | Y` union syntax (Python 3.10+).
- **Data validation:** Use `pydantic` models or `@dataclass(frozen=True)` for structured inputs, configs, and LLM tool schemas instead of untyped dicts.
- **Error handling:** Catch specific exceptions—never use bare `except:` or silently swallow errors. Re-raise with context (`raise ... from err`).
- **Async & I/O:** Do not mix blocking I/O inside `async def` functions. Always use context managers (`with` / `async with`) for files, HTTP clients, and DB connections.
- **Logging:** Use structured logging (`logging` or `structlog`), never `print()` in application code. Do not log secrets or full PII payloads.

## TypeScript Standards
- **Tooling:** Assume `strict: true` in `tsconfig.json`. Match the repo's existing package manager (`npm`, `pnpm`, or `bun`) and linter/formatter (`eslint`/`prettier` or `biome`).
- **Colors:** All color values live as tokens in `frontend/src/styles/tokens.css` only. No hardcoded hex colors in any other `.ts`, `.tsx`, or `.css` file, so light and dark modes can share one token set.
- **Typing:** Avoid `any`; use `unknown` and narrow types explicitly. Prefer `interface` for extensible object shapes and `type` for unions/intersections. Do not use non-null assertions (`!`) without a guard.
- **Validation:** Validate all external data (API responses, env vars, tool outputs) at runtime using `zod` (or the repo's schema library) rather than relying on `as` type casts.
- **Async & errors:** Always handle rejected promises (`try/catch` around `await` or explicit `.catch()`). Use explicit return types on exported functions.
- **Modules & style:** Use named exports over default exports (except where a framework requires default exports, e.g., Next.js pages). Prefer `const` and pure functions where practical.
- **UI / React (if applicable):** Keep components small and focused; avoid `useEffect` for derived state; always clean up subscriptions and timers.

## Testing Expectations
- Add or update unit tests for new logic and bug fixes.
- Mock external network/LLM API calls so tests run deterministically and offline.
- Keep test names descriptive (`test_<behavior>_when_<condition>`).