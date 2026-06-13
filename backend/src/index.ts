import express, { Request, Response } from 'express';
import cors from 'cors';
import { repo } from './db';
import { Form, FormColumn, LogEntry } from './types';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 4000;

// Shape returned to the client for an entry: its id/time + a map of columnId -> value
function serializeEntry(entry: LogEntry) {
  const values: Record<number, string> = {};
  for (const v of repo.valuesForEntry(entry.id)) {
    values[v.form_column_id] = v.value;
  }
  return { id: entry.id, recorded_at: entry.recorded_at, values };
}

// =========================================================================
// FORMS
// =========================================================================

// List all form templates (each with its columns, sorted by sequence)
app.get('/api/forms', (_req: Request, res: Response) => {
  const forms = repo.listForms().map((form) => ({
    ...form,
    columns: repo.listColumns(form.id),
  }));
  res.json(forms);
});

// Get a single form template with its columns
app.get('/api/forms/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const form = repo.getForm(id);
  if (!form) return res.status(404).json({ error: 'Form not found' });
  res.json({ ...form, columns: repo.listColumns(id) });
});

// Create a form template with its dynamic columns
// body: { title, code, form_type, columns: [{ column_name, data_type }] }
app.post('/api/forms', (req: Request, res: Response) => {
  const { title, code, form_type, columns } = req.body ?? {};

  if (!title || !code) {
    return res.status(400).json({ error: 'title and code are required' });
  }

  const form: Form = repo.createForm({
    title: String(title),
    code: String(code),
    form_type: Number(form_type) === 1 ? 1 : 0,
  });

  const created: FormColumn[] = [];
  if (Array.isArray(columns)) {
    columns.forEach((col: any, index: number) => {
      if (!col?.column_name) return;
      const column = repo.createColumn({
        form_id: form.id,
        column_name: String(col.column_name),
        data_type: ['string', 'number', 'boolean'].includes(col.data_type)
          ? col.data_type
          : 'string',
        sequence: index + 1,
      });
      created.push(column);
    });
  }

  res.status(201).json({ ...form, columns: created });
});

// =========================================================================
// LOG SHEETS
// =========================================================================

// List all log sheets (with a little form info attached for the list view)
app.get('/api/sheets', (_req: Request, res: Response) => {
  const sheets = repo.listSheets().map((sheet) => {
    const form = repo.getForm(sheet.form_id);
    return {
      ...sheet,
      form_title: form?.title ?? '(unknown form)',
      form_type: form?.form_type ?? 0,
    };
  });
  res.json(sheets);
});

// Create a new log sheet. Default status is 'Draft'.
// body: { form_id, sheet_no, target_date, shift }
app.post('/api/sheets', (req: Request, res: Response) => {
  const { form_id, sheet_no, target_date, shift } = req.body ?? {};

  const form = repo.getForm(Number(form_id));
  if (!form) return res.status(400).json({ error: 'Invalid form_id' });
  if (!sheet_no) return res.status(400).json({ error: 'sheet_no is required' });

  const sheet = repo.createSheet({
    form_id: form.id,
    sheet_no: String(sheet_no),
    target_date: String(target_date ?? ''),
    shift: String(shift ?? ''),
    status: 'Draft',
  });
  res.status(201).json(sheet);
});

// Full detail for the data-entry page:
// the sheet, its form, the columns, and all saved entries (with values).
app.get('/api/sheets/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const sheet = repo.getSheet(id);
  if (!sheet) return res.status(404).json({ error: 'Log sheet not found' });

  const form = repo.getForm(sheet.form_id);
  const columns = repo.listColumns(sheet.form_id);
  const entries = repo.listEntries(id).map(serializeEntry);

  res.json({ sheet, form, columns, entries });
});

// Approve a sheet -> status becomes 'Approved'
app.patch('/api/sheets/:id/approve', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const sheet = repo.getSheet(id);
  if (!sheet) return res.status(404).json({ error: 'Log sheet not found' });
  repo.setSheetStatus(id, 'Approved');
  res.json({ ...sheet, status: 'Approved' });
});

// Change a sheet's status in either direction ('Draft' <-> 'Approved').
// body: { status: 'Draft' | 'Approved' }
app.patch('/api/sheets/:id/status', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const sheet = repo.getSheet(id);
  if (!sheet) return res.status(404).json({ error: 'Log sheet not found' });

  const status = String(req.body?.status ?? '');
  if (!['Draft', 'Approved'].includes(status)) {
    return res.status(400).json({ error: "status must be 'Draft' or 'Approved'" });
  }
  repo.setSheetStatus(id, status);
  res.json({ ...sheet, status });
});

// =========================================================================
// LOG ENTRIES (rows) + their values (cells)
// =========================================================================

// Add a new row to a sheet.
// body: { values: { [form_column_id]: value } }
app.post('/api/sheets/:id/entries', (req: Request, res: Response) => {
  const sheetId = Number(req.params.id);
  const sheet = repo.getSheet(sheetId);
  if (!sheet) return res.status(404).json({ error: 'Log sheet not found' });

  const entry = repo.createEntry({
    log_sheet_id: sheetId,
    recorded_at: new Date().toISOString(),
  });

  const incoming = (req.body?.values ?? {}) as Record<string, unknown>;
  const validColumnIds = new Set(
    repo.listColumns(sheet.form_id).map((c) => c.id),
  );

  for (const [columnId, value] of Object.entries(incoming)) {
    const colId = Number(columnId);
    if (!validColumnIds.has(colId)) continue;
    repo.createValue({
      log_entry_id: entry.id,
      form_column_id: colId,
      value: value == null ? '' : String(value),
    });
  }

  res.status(201).json(serializeEntry(entry));
});

app.listen(PORT, () => {
  console.log(`API ready on http://localhost:${PORT}`);
});
