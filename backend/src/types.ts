// ---- Core entity types ----

export interface Form {
  id: number;
  title: string;
  code: string;
  /** 0 = 1D type (no Approve button), 1 = 2D type (has Approve button) */
  form_type: number;
}

export interface FormColumn {
  id: number;
  form_id: number;
  column_name: string;
  /** 'string' | 'number' | 'boolean' */
  data_type: string;
  sequence: number;
}

export interface LogSheet {
  id: number;
  form_id: number;
  sheet_no: string;
  target_date: string;
  shift: string;
  /** 'Draft' | 'Approved' */
  status: string;
}

export interface LogEntry {
  id: number;
  log_sheet_id: number;
  recorded_at: string;
}

export interface LogValue {
  id: number;
  log_entry_id: number;
  form_column_id: number;
  /** Stored as string, parsed on the client based on data_type */
  value: string;
}
