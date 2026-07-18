# money-tracker

A simple personal finance / expense tracker. Add income and expense
transactions, categorize them, and see a running balance.

## Tech stack

- **Backend** (`server/`): Node.js + Express + TypeScript. Data is persisted to a
  local JSON file (`server/data/transactions.json`) — no database or native
  modules required.
- **Frontend** (`client/`): React + TypeScript, built with Vite. Talks to the
  API via a dev proxy (`/api` → `http://localhost:3001`).
- **Monorepo**: npm workspaces. A single `npm install` at the root installs both.

## Getting started

```bash
npm install      # install all workspace dependencies
npm run dev      # start API (:3001) and client (:5173) together
```

Then open http://localhost:5173.

## Scripts (run from repo root)

| Command | Description |
| --- | --- |
| `npm run dev` | Run server + client together (hot reload) |
| `npm run dev:server` | Run only the API (port 3001) |
| `npm run dev:client` | Run only the Vite dev server (port 5173) |
| `npm run build` | Type-check + build both workspaces |
| `npm run lint` | Lint both workspaces |
| `npm test` | Run backend unit/integration tests (Vitest) |

## API

- `GET /api/health` → `{ "status": "ok" }`
- `GET /api/transactions` → `{ transactions, summary }`
- `POST /api/transactions` → body `{ description, amount, type, category, date? }`
- `DELETE /api/transactions/:id`

`type` must be `"income"` or `"expense"`; `amount` must be a positive number.

## Configuration

- `PORT` — API port (default `3001`).
- `DATA_FILE` — path to the JSON data file (default `server/data/transactions.json`).
