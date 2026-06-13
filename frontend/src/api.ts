import {
  FormWithColumns,
  LogSheet,
  LogSheetListItem,
  LogEntryView,
  SheetDetail,
} from './types';

async function http<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Forms
  listForms: () => http<FormWithColumns[]>('/api/forms'),
  createForm: (payload: {
    title: string;
    code: string;
    form_type: number;
    columns: { column_name: string; data_type: string }[];
  }) =>
    http<FormWithColumns>('/api/forms', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Sheets
  listSheets: () => http<LogSheetListItem[]>('/api/sheets'),
  createSheet: (payload: {
    form_id: number;
    sheet_no: string;
    target_date: string;
    shift: string;
  }) =>
    http<LogSheet>('/api/sheets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSheet: (id: number) => http<SheetDetail>(`/api/sheets/${id}`),
  setSheetStatus: (id: number, status: 'Draft' | 'Approved') =>
    http<LogSheet>(`/api/sheets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Entries (rows)
  addEntry: (sheetId: number, values: Record<number, string>) =>
    http<LogEntryView>(`/api/sheets/${sheetId}/entries`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    }),
};
