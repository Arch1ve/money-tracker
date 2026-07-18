# AGENTS.md

## Cursor Cloud specific instructions

This is a `money-tracker` monorepo using **npm workspaces** with two services:

- `server/` — Express + TypeScript API on port **3001**. Persists to a JSON file
  at `server/data/transactions.json` (created on first write; no DB/native deps).
- `client/` — React + Vite dev server on port **5173**, which proxies `/api` to
  the server. **The client depends on the server being up** for data to load.

Standard commands are documented in `README.md` (root `npm run dev`, `build`,
`lint`, `test`). Prefer `npm run dev` from the repo root to start both services.

Non-obvious notes:
- The API port and data-file path are overridable via the `PORT` and `DATA_FILE`
  env vars. Tests use a temp `DATA_FILE` and never touch `server/data/`.
- `server/data/*.json` is gitignored (only `.gitkeep` is tracked), so a fresh
  clone starts with an empty ledger — this is expected, not a bug.
- `npm test` runs only backend tests (Vitest); the client has no test suite yet,
  so "no tests" for the client is expected.
