import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { Form, FormColumn, LogSheet, LogEntry, LogValue } from './types';

// ---- SQLite-backed storage ----
// Uses Node's built-in `node:sqlite` (no native module to compile). Data is
// persisted to a file next to the backend, so it now survives restarts.
// Override the location with DB_FILE (use ':memory:' for an ephemeral db).

const dbFile = process.env.DB_FILE ?? path.join(__dirname, '..', 'data.sqlite');
const sqlite = new DatabaseSync(dbFile);

sqlite.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS forms (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    title     TEXT NOT NULL,
    code      TEXT NOT NULL,
    form_type INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS form_columns (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    form_id     INTEGER NOT NULL REFERENCES forms(id),
    column_name TEXT NOT NULL,
    data_type   TEXT NOT NULL DEFAULT 'string',
    sequence    INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS log_sheets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    form_id     INTEGER NOT NULL REFERENCES forms(id),
    sheet_no    TEXT NOT NULL,
    target_date TEXT NOT NULL DEFAULT '',
    shift       TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'Draft'
  );

  CREATE TABLE IF NOT EXISTS log_entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    log_sheet_id INTEGER NOT NULL REFERENCES log_sheets(id),
    recorded_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS log_values (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    log_entry_id  INTEGER NOT NULL REFERENCES log_entries(id),
    form_column_id INTEGER NOT NULL REFERENCES form_columns(id),
    value         TEXT NOT NULL DEFAULT ''
  );
`);

// ---- Repository: typed wrappers around prepared statements ----

export const repo = {
  // FORMS
  listForms(): Form[] {
    return sqlite.prepare('SELECT * FROM forms ORDER BY id').all() as unknown as Form[];
  },
  getForm(id: number): Form | undefined {
    return sqlite.prepare('SELECT * FROM forms WHERE id = ?').get(id) as unknown as
      | Form
      | undefined;
  },
  createForm(form: Omit<Form, 'id'>): Form {
    const info = sqlite
      .prepare('INSERT INTO forms (title, code, form_type) VALUES (?, ?, ?)')
      .run(form.title, form.code, form.form_type);
    return { id: Number(info.lastInsertRowid), ...form };
  },

  // FORM COLUMNS
  listColumns(formId: number): FormColumn[] {
    return sqlite
      .prepare('SELECT * FROM form_columns WHERE form_id = ? ORDER BY sequence')
      .all(formId) as unknown as FormColumn[];
  },
  createColumn(col: Omit<FormColumn, 'id'>): FormColumn {
    const info = sqlite
      .prepare(
        'INSERT INTO form_columns (form_id, column_name, data_type, sequence) VALUES (?, ?, ?, ?)',
      )
      .run(col.form_id, col.column_name, col.data_type, col.sequence);
    return { id: Number(info.lastInsertRowid), ...col };
  },

  // LOG SHEETS
  listSheets(): LogSheet[] {
    return sqlite.prepare('SELECT * FROM log_sheets ORDER BY id').all() as unknown as LogSheet[];
  },
  getSheet(id: number): LogSheet | undefined {
    return sqlite.prepare('SELECT * FROM log_sheets WHERE id = ?').get(id) as unknown as
      | LogSheet
      | undefined;
  },
  createSheet(sheet: Omit<LogSheet, 'id'>): LogSheet {
    const info = sqlite
      .prepare(
        'INSERT INTO log_sheets (form_id, sheet_no, target_date, shift, status) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        sheet.form_id,
        sheet.sheet_no,
        sheet.target_date,
        sheet.shift,
        sheet.status,
      );
    return { id: Number(info.lastInsertRowid), ...sheet };
  },
  setSheetStatus(id: number, status: string): void {
    sqlite.prepare('UPDATE log_sheets SET status = ? WHERE id = ?').run(status, id);
  },

  // LOG ENTRIES
  listEntries(sheetId: number): LogEntry[] {
    return sqlite
      .prepare('SELECT * FROM log_entries WHERE log_sheet_id = ? ORDER BY id')
      .all(sheetId) as unknown as LogEntry[];
  },
  createEntry(entry: Omit<LogEntry, 'id'>): LogEntry {
    const info = sqlite
      .prepare('INSERT INTO log_entries (log_sheet_id, recorded_at) VALUES (?, ?)')
      .run(entry.log_sheet_id, entry.recorded_at);
    return { id: Number(info.lastInsertRowid), ...entry };
  },

  // LOG VALUES
  valuesForEntry(entryId: number): LogValue[] {
    return sqlite
      .prepare('SELECT * FROM log_values WHERE log_entry_id = ?')
      .all(entryId) as unknown as LogValue[];
  },
  createValue(val: Omit<LogValue, 'id'>): LogValue {
    const info = sqlite
      .prepare(
        'INSERT INTO log_values (log_entry_id, form_column_id, value) VALUES (?, ?, ?)',
      )
      .run(val.log_entry_id, val.form_column_id, val.value);
    return { id: Number(info.lastInsertRowid), ...val };
  },
};

// ---- Seed data on first run only (skip if the db already has forms) ----

function seed() {
  const count = sqlite.prepare('SELECT COUNT(*) AS n FROM forms').get() as {
    n: number;
  };
  if (count.n > 0) return;

  // A 2D-type form (has Approve button)
  const tempLog = repo.createForm({
    title: 'Temperature Log',
    code: 'TEMP-LOG',
    form_type: 1,
  });
  repo.createColumn({ form_id: tempLog.id, column_name: 'Location', data_type: 'string', sequence: 1 });
  repo.createColumn({ form_id: tempLog.id, column_name: 'Temperature (°C)', data_type: 'number', sequence: 2 });
  repo.createColumn({ form_id: tempLog.id, column_name: 'Within Range?', data_type: 'boolean', sequence: 3 });

  // A 1D-type form (no Approve button)
  const visitorLog = repo.createForm({
    title: 'Visitor Sign-In',
    code: 'VISITOR',
    form_type: 0,
  });
  repo.createColumn({ form_id: visitorLog.id, column_name: 'Visitor Name', data_type: 'string', sequence: 1 });
  repo.createColumn({ form_id: visitorLog.id, column_name: 'Badge Number', data_type: 'number', sequence: 2 });

  // A sample sheet for the temperature log
  repo.createSheet({
    form_id: tempLog.id,
    sheet_no: 'LOG-001',
    target_date: '2026-06-13',
    shift: 'Morning',
    status: 'Draft',
  });
}

seed();
