export interface Form {
  id: number;
  title: string;
  code: string;
  form_type: number; // 0 = 1D (no approve), 1 = 2D (approve)
}

export interface FormColumn {
  id: number;
  form_id: number;
  column_name: string;
  data_type: string; // 'string' | 'number' | 'boolean'
  sequence: number;
}

export interface FormWithColumns extends Form {
  columns: FormColumn[];
}

export interface LogSheet {
  id: number;
  form_id: number;
  sheet_no: string;
  target_date: string;
  shift: string;
  status: string; // 'Draft' | 'Approved'
}

export interface LogSheetListItem extends LogSheet {
  form_title: string;
  form_type: number;
}

export interface LogEntryView {
  id: number;
  recorded_at: string;
  values: Record<number, string>; // form_column_id -> value
}

export interface SheetDetail {
  sheet: LogSheet;
  form: Form;
  columns: FormColumn[];
  entries: LogEntryView[];
}
