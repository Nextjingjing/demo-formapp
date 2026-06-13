# Role & Goal
You are an expert full-stack developer. Your task is to create a super simple, functional Demo Application (Frontend + Backend) using Node.js with TypeScript for both sides. 

This app is a Dynamic Log Sheet system where users can create a "Form Template" with dynamic columns, and then create "Log Sheets" to fill in rows of data based on those columns.

## Tech Stack (Keep it as simple as possible)
- **Backend:** Node.js, Express, TypeScript (Use In-Memory Arrays or a simple local JSON file/SQLite for storage so it requires zero DB setup).
- **Frontend:** React, Vite, TypeScript, Tailwind CSS (Single-page app with simple UI).
- **Project Structure:** A single monorepo with `backend/` and `frontend/` folders.

---

## Data Models (Simplified)

Please implement the following 5 core entities using TypeScript interfaces/types:

1. **FORM** (The template)
   - `id`: number
   - `title`: string
   - `code`: string
   - `form_type`: number (0 = 1D type / No Approve button, 1 = 2D type / Has Approve button)

2. **FORM_COLUMN** (Defines the fields in the form)
   - `id`: number
   - `form_id`: number (FK to FORM)
   - `column_name`: string
   - `data_type`: string (e.g., 'string', 'number', 'boolean')
   - `sequence`: number

3. **LOG_SHEET** (An instance of a Form created for a specific day/shift)
   - `id`: number
   - `form_id`: number (FK to FORM)
   - `sheet_no`: string (e.g., 'LOG-001')
   - `target_date`: string
   - `shift`: string
   - `status`: string (e.g., 'Draft', 'Approved')

4. **LOG_ENTRY** (A single row of data inside a Log Sheet)
   - `id`: number
   - `log_sheet_id`: number (FK to LOG_SHEET)
   - `recorded_at`: string

5. **LOG_VALUE** (The actual cell value for a specific column in a row)
   - `id`: number
   - `log_entry_id`: number (FK to LOG_ENTRY)
   - `form_column_id`: number (FK to FORM_COLUMN)
   - `value`: string (Stored as string, but parsed based on data_type)

---

## Core Features & UI Pages Required

### 1. Form Management Page
- View list of Form Templates.
- A simple form to **Create a New Form Template** with Title, Code, and **Form Type** (Dropdown selection: "0: 1D Type" or "1: 2D Type").
- Dynamically **Add Multiple Columns** (defining `column_name` and `data_type`).

### 2. Log Sheet List & Creation Page
- View list of created Log Sheets (showing their current `status` like 'Draft' or 'Approved').
- A button/form to **Create a New Log Sheet** by selecting a Form Template, entering a `sheet_no`, `target_date`, and `shift`. (Default status is 'Draft').

### 3. Log Data Entry Page (The Main Demo Feature)
- When clicking into a Log Sheet, it should render a dynamic **Table**.
- The **Table Headers** must be generated dynamically from the `FORM_COLUMN`s associated with that sheet's Form.
- A form/row input to **Add a New Row (LOG_ENTRY)**: it should show inputs matching the exact data types defined in the columns. Clicking "Save Row" saves the entry.
- **Conditional Approve Button Logic based on `form_type`:**
  - If the associated Form has `form_type === 1` (2D Type): Display an **"Approve" button** at the top or bottom of the page. Clicking this button will call the backend to update the `LOG_SHEET.status` to 'Approved'.
  - If the associated Form has `form_type === 0` (1D Type): **Do NOT show** the Approve button at all.
- Displays all saved rows in the table correctly.

---

## Output Guidelines
1. Provide a step-by-step guide to initialize both `backend` and `frontend` folders.
2. Provide complete, working code for files (no placeholders or "left as an exercise").
3. Make the API endpoints clean and minimal (e.g., `GET /api/forms`, `POST /api/forms`, `PATCH /api/sheets/:id/approve`).
4. Ensure the UI looks clean using Tailwind CSS.