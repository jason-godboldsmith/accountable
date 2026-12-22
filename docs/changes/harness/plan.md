1. Install frontend lint/format tooling: eslint, prettier, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-jsx-a11y.
2. Configure frontend ESLint (recommended TypeScript, React Hooks, jsx-a11y, complexity max 15) and Prettier.
3. Add ruff and ty to backend dev dependencies via uv; configure ruff format/check with C901 max 15.
4. Add gitleaks config allowing the git-ignored .env.
5. Add unit test coverage thresholds of at least 80% (vitest and pytest).
6. Add root npm scripts: check, check:quick, format.
7. Run the checks and fix anything they find without weakening rules.
8. Add `npm run check` to AGENTS.md and run `npm run check`, showing the output.
9. Update docs/STATUS.md.
