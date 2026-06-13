import { useEffect, useState } from 'react';
import { api } from '../api';
import { FormColumn, SheetDetail } from '../types';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';

interface Props {
  sheetId: number;
  onBack: () => void;
}

// Build a blank draft row: one empty value per column.
function blankDraft(columns: FormColumn[]): Record<number, string> {
  const draft: Record<number, string> = {};
  for (const c of columns) draft[c.id] = c.data_type === 'boolean' ? 'false' : '';
  return draft;
}

// Render a saved cell value according to its column's data type.
function displayValue(dataType: string, raw: string | undefined): React.ReactNode {
  if (raw == null || raw === '') return <span className="text-gray-300">—</span>;
  if (dataType === 'boolean')
    return raw === 'true' ? (
      <span className="text-emerald-600">✔ Yes</span>
    ) : (
      <span className="text-gray-400">✗ No</span>
    );
  return raw;
}

export default function LogEntryPage({ sheetId, onBack }: Props) {
  const toast = useToast();
  const [detail, setDetail] = useState<SheetDetail | null>(null);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [confirmTo, setConfirmTo] = useState<'Draft' | 'Approved' | null>(null);
  const [error, setError] = useState('');

  const load = () =>
    api
      .getSheet(sheetId)
      .then((d) => {
        setDetail(d);
        setDraft(blankDraft(d.columns));
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetId]);

  if (!detail) {
    return (
      <div className="text-sm text-gray-500">
        {error ? <span className="text-red-600">{error}</span> : 'Loading…'}
      </div>
    );
  }

  const { sheet, form, columns, entries } = detail;
  const isApproved = sheet.status === 'Approved';
  const showApprove = form.form_type === 1; // 2D type only

  const draftFilledCount = columns.filter(
    (c) => draft[c.id] && draft[c.id] !== 'false' && draft[c.id] !== '',
  ).length;

  const saveRow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.addEntry(sheetId, draft);
      await load();
      toast('success', 'Row saved');
    } catch (err: any) {
      setError(err.message);
      toast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (next: 'Draft' | 'Approved') => {
    setStatusBusy(true);
    setError('');
    try {
      await api.setSheetStatus(sheetId, next);
      await load();
      toast(
        'success',
        next === 'Approved' ? 'Sheet approved' : 'Sheet returned to Draft',
      );
    } catch (err: any) {
      setError(err.message);
      toast('error', err.message);
    } finally {
      setStatusBusy(false);
      setConfirmTo(null);
    }
  };

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="text-sm text-indigo-600 hover:underline inline-flex items-center gap-1"
      >
        ← Back to Log Sheets
      </button>

      {/* Header */}
      <div className="bg-white rounded-xl border shadow-sm p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">{sheet.sheet_no}</h2>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                isApproved
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {isApproved ? '✔ Approved' : '● Draft'}
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded ${
                showApprove
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {showApprove ? '2D · Approvable' : '1D'}
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1.5">
            {form.title} · {sheet.target_date || 'no date'} ·{' '}
            {sheet.shift || 'no shift'}
          </p>
        </div>

        {/* Status action — only for 2D forms */}
        {showApprove && (
          <div className="flex flex-col items-end gap-1">
            {isApproved ? (
              <button
                onClick={() => setConfirmTo('Draft')}
                className="rounded-md px-4 py-2 text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                ↩ Change back to Draft
              </button>
            ) : (
              <button
                onClick={() => setConfirmTo('Approved')}
                className="rounded-md px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm"
              >
                Send for Approval
              </button>
            )}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Approved notice */}
      {isApproved && (
        <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
          <span>🔒</span>
          <span>
            This sheet is approved and locked. Change it back to Draft to add
            more rows.
          </span>
        </div>
      )}

      {/* Dynamic data table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3 w-12">#</th>
              {columns.map((c) => (
                <th key={c.id} className="text-left px-4 py-3">
                  {c.column_name}
                  <span className="ml-1 normal-case text-gray-400">
                    ({c.data_type})
                  </span>
                </th>
              ))}
              <th className="text-left px-4 py-3">Recorded At</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 2}
                  className="px-4 py-10 text-center text-gray-400"
                >
                  No rows yet.{' '}
                  {isApproved ? 'This sheet has no data.' : 'Add one below 👇'}
                </td>
              </tr>
            )}
            {entries.map((entry, idx) => (
              <tr key={entry.id} className="border-t hover:bg-gray-50/60">
                <td className="px-4 py-3 text-gray-400">{idx + 1}</td>
                {columns.map((c) => (
                  <td key={c.id} className="px-4 py-3">
                    {displayValue(c.data_type, entry.values[c.id])}
                  </td>
                ))}
                <td className="px-4 py-3 text-gray-500 text-xs">
                  {new Date(entry.recorded_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>

          {/* Add-row input line (hidden once approved) */}
          {!isApproved && (
            <tfoot>
              <tr className="border-t bg-indigo-50/40">
                <td className="px-4 py-3 text-indigo-400 font-semibold">+</td>
                {columns.map((c) => (
                  <td key={c.id} className="px-4 py-2">
                    {c.data_type === 'boolean' ? (
                      <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-indigo-600"
                          checked={draft[c.id] === 'true'}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              [c.id]: String(e.target.checked),
                            }))
                          }
                        />
                        {draft[c.id] === 'true' ? 'Yes' : 'No'}
                      </label>
                    ) : (
                      <input
                        type={c.data_type === 'number' ? 'number' : 'text'}
                        className="w-full border rounded-md px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none"
                        value={draft[c.id] ?? ''}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, [c.id]: e.target.value }))
                        }
                        placeholder={c.data_type}
                      />
                    )}
                  </td>
                ))}
                <td className="px-4 py-2">
                  <button
                    onClick={saveRow}
                    disabled={saving || draftFilledCount === 0}
                    title={
                      draftFilledCount === 0 ? 'Fill in at least one field' : ''
                    }
                    className="bg-indigo-600 text-white rounded-md px-4 py-1.5 text-sm font-medium hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {saving ? 'Saving…' : '+ Save Row'}
                  </button>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <p className="text-xs text-gray-400">
        {entries.length} row{entries.length === 1 ? '' : 's'} recorded
      </p>

      <ConfirmDialog
        open={confirmTo !== null}
        title={confirmTo === 'Approved' ? 'Approve this sheet?' : 'Return to Draft?'}
        message={
          confirmTo === 'Approved'
            ? `Sheet ${sheet.sheet_no} will be marked Approved and locked from further edits. You can change it back later.`
            : `Sheet ${sheet.sheet_no} will go back to Draft so you can add or edit rows.`
        }
        confirmLabel={confirmTo === 'Approved' ? 'Approve' : 'Change to Draft'}
        tone={confirmTo === 'Approved' ? 'primary' : 'danger'}
        loading={statusBusy}
        onConfirm={() => confirmTo && changeStatus(confirmTo)}
        onCancel={() => setConfirmTo(null)}
      />
    </div>
  );
}
