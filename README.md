# Dynamic Log Sheet — Demo App

A tiny full-stack demo. Users create **Form Templates** with dynamic columns,
then create **Log Sheets** and fill in rows of data matching those columns.
2D-type forms (`form_type === 1`) get an **Approve** button; 1D-type forms don't.

- **Backend:** Node + Express + TypeScript, in-memory storage (zero DB setup)
- **Frontend:** React + Vite + TypeScript + Tailwind CSS

```
demo-formapp/
├── backend/    # Express API on :4000
└── frontend/   # Vite dev server on :5173 (proxies /api -> :4000)
```

## Run it

Open **two terminals**.

### 1. Backend

```bash
cd backend
npm install
npm run dev          # http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Open http://localhost:5173. The backend ships with seed data (a 2D "Temperature
Log" form, a 1D "Visitor Sign-In" form, and one draft sheet) so there's
something to click immediately. Data lives in memory and resets when the
backend restarts.

## API

| Method | Endpoint                      | Purpose                                  |
| ------ | ----------------------------- | ---------------------------------------- |
| GET    | `/api/forms`                  | List form templates (with columns)       |
| GET    | `/api/forms/:id`              | One form template + columns              |
| POST   | `/api/forms`                  | Create a form + its columns              |
| GET    | `/api/sheets`                 | List log sheets                          |
| POST   | `/api/sheets`                 | Create a log sheet (status defaults Draft) |
| GET    | `/api/sheets/:id`             | Sheet detail: form, columns, entries     |
| POST   | `/api/sheets/:id/entries`     | Add a row of values                      |
| PATCH  | `/api/sheets/:id/approve`     | Set sheet status to Approved             |
| PATCH  | `/api/sheets/:id/status`      | Set status either way (`Draft`/`Approved`) |

### Example payloads

Create a form:

```json
POST /api/forms
{
  "title": "Temperature Log",
  "code": "TEMP-LOG",
  "form_type": 1,
  "columns": [
    { "column_name": "Location", "data_type": "string" },
    { "column_name": "Temp", "data_type": "number" }
  ]
}
```

Add a row (keys are `form_column_id`):

```json
POST /api/sheets/1/entries
{ "values": { "1": "Freezer A", "2": "-18" } }
```
