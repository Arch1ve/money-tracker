<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cursor Cloud specific instructions

Next.js 16 (App Router, Turbopack) + `better-sqlite3`. Standard commands live in
`package.json` / `README.md`: `npm run dev` (dev server on port **3000**),
`npm run build`, `npm run lint`, and `npm run smoke`.

Non-obvious notes:
- Data lives in a single SQLite file `data/money.db` (gitignored, created on
  first request; system categories are seeded automatically). A fresh clone
  therefore starts empty — that is expected.
- To reset all data, stop the dev server, `rm -rf data`, then restart it.
  `better-sqlite3` caches the connection for the life of the server process, so
  deleting the DB file without a restart leaves the server writing to a stale
  handle.
- `npm run smoke` parses `fixtures/sample-tbank.csv` and exercises the lib layer
  offline — it does NOT need the dev server running. Use it as a fast check.
- CSV import: upload `fixtures/sample-tbank.csv` (873 rows) on the "Импорт" page,
  or `POST` it to `/api/import` as multipart `file=@...`. Imports are
  deduplicated, so re-importing the same file adds 0 rows.
- `better-sqlite3` is native but installs from a prebuilt binary; `make`, `g++`,
  and `python3` are present as a compile fallback.
