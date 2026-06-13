# CLAUDE.md

Guidance for working in this repo across sessions.

## What this is

A small full-stack demo: a **Dynamic Log Sheet** system. Users define **Form
Templates** with dynamic columns, create **Log Sheets** from a template, and
fill in rows of data whose inputs match each column's data type. 2D-type forms
support an approval workflow; 1D-type forms do not.

Monorepo:

```
demo-formapp/
├── backend/    # Express + TypeScript API, in-memory storage (port 4000)
└── frontend/   # React + Vite + TS + Tailwind (port 5173, proxies /api -> 4000)
```

## Run it (two terminals)

```bash
cd backend  && npm install && npm run dev     # http://localhost:4000
cd frontend && npm install && npm run dev     # http://localhost:5173
```

Verify before declaring done:
- Backend: `cd backend && npx tsc --noEmit`
- Frontend: `cd frontend && npm run build` (runs `tsc` + vite build)

The backend seeds data on first boot (one 2D "Temperature Log", one 1D "Visitor
Sign-In", one draft sheet `LOG-001`) **only when the database is empty**.
**Storage is SQLite** via Node's built-in `node:sqlite` (no native module to
compile), persisted to `backend/data.sqlite`, so **data survives restarts**.
Override the location with the `DB_FILE` env var (use `:memory:` for an
ephemeral db). Delete `data.sqlite` to get a fresh re-seed.

`db.ts` owns the schema + a `repo` object of typed prepared-statement wrappers;
`index.ts` talks only to `repo` (no raw SQL in the route handlers).

## Data model (5 entities)

`FORM` → has many `FORM_COLUMN`. `LOG_SHEET` (instance of a FORM) → has many
`LOG_ENTRY` (rows) → each has many `LOG_VALUE` (cells, one per column, stored as
string and parsed client-side by `data_type`).

- `FORM.form_type`: **0 = 1D (no Approve)**, **1 = 2D (approvable)**. This flag
  drives the conditional Approve UI — preserve that meaning.
- `LOG_SHEET.status`: `'Draft' | 'Approved'`.
- `FORM_COLUMN.data_type`: `'string' | 'number' | 'boolean'`.

Types live in `backend/src/types.ts` and `frontend/src/types.ts` — keep them in
sync when changing a shape.

## API (backend/src/index.ts)

| Method | Endpoint                   | Purpose                                  |
| ------ | -------------------------- | ---------------------------------------- |
| GET    | `/api/forms`               | List forms (each with sorted columns)    |
| GET    | `/api/forms/:id`           | One form + columns                       |
| POST   | `/api/forms`               | Create form + columns                    |
| GET    | `/api/sheets`              | List sheets (+ form_title, form_type)    |
| POST   | `/api/sheets`              | Create sheet (status defaults `Draft`)   |
| GET    | `/api/sheets/:id`          | Detail: sheet, form, columns, entries    |
| POST   | `/api/sheets/:id/entries`  | Add a row; body `{ values: {colId: v} }` |
| PATCH  | `/api/sheets/:id/approve`  | One-way set to `Approved` (legacy)       |
| PATCH  | `/api/sheets/:id/status`   | Set `Draft`/`Approved` either way        |

Approval is **reversible**: the UI uses `/status` so an approved sheet can be
returned to Draft. `/approve` is kept only for backward compatibility.

## Frontend structure (frontend/src)

- `App.tsx` — state-based navigation (no router): `forms` | `sheets` | `entry`.
- `api.ts` — thin fetch wrapper; all server calls go through `api.*`.
- `pages/FormsPage.tsx` — list + create form with dynamic columns.
- `pages/SheetsPage.tsx` — list + create log sheets.
- `pages/LogEntryPage.tsx` — **the main feature**: dynamic table whose headers
  come from the form's columns, type-aware row inputs, and the approval flow.
- `components/Toast.tsx` — `useToast()` for `success | error | info` toasts;
  app is wrapped in `<ToastProvider>` in `main.tsx`.
- `components/ConfirmDialog.tsx` — modal used to confirm status changes.

## Conventions

- Both sides are strict TypeScript. Frontend has `noUnusedLocals` /
  `noUnusedParameters` on — unused imports/vars fail the build.
- Styling is Tailwind utility classes; indigo = primary, emerald = approve,
  amber = draft, red = destructive/error. Reuse the toast + confirm components
  for user feedback rather than `alert()`.
- The Approve button must only render for `form_type === 1`. Don't show it for 1D.

## Dependency note

`frontend` runs on **vite 8**, which requires **`@vitejs/plugin-react` v6+**
(v4 peers only support vite ≤7). If you bump one, bump the other together or
`npm install` fails with ERESOLVE.

## Likely next steps (not yet done)

- Edit/delete rows; validation per `data_type` on the backend.
- Real routing (URLs per page/sheet).
