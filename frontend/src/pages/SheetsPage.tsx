import { useEffect, useState } from 'react';
import { api } from '../api';
import { FormWithColumns, LogSheetListItem } from '../types';
import { useToast } from '../components/Toast';

interface Props {
  onOpenSheet: (sheetId: number) => void;
}

export default function SheetsPage({ onOpenSheet }: Props) {
  const toast = useToast();
  const [sheets, setSheets] = useState<LogSheetListItem[]>([]);
  const [forms, setForms] = useState<FormWithColumns[]>([]);
  const [formId, setFormId] = useState<number | ''>('');
  const [sheetNo, setSheetNo] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [shift, setShift] = useState('Morning');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([api.listSheets(), api.listForms()])
      .then(([s, f]) => {
        setSheets(s);
        setForms(f);
        if (formId === '' && f.length > 0) setFormId(f[0].id);
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (formId === '' || !sheetNo.trim()) {
      setError('Select a form and enter a sheet number.');
      return;
    }
    setSaving(true);
    try {
      await api.createSheet({
        form_id: Number(formId),
        sheet_no: sheetNo,
        target_date: targetDate,
        shift,
      });
      setSheetNo('');
      setTargetDate('');
      await load();
      toast('success', `Log sheet ${sheetNo} created`);
    } catch (err: any) {
      setError(err.message);
      toast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Create sheet */}
      <section className="bg-white rounded-lg border shadow-sm p-6">
        <h2 className="text-base font-semibold mb-4">Create a Log Sheet</h2>
        <form onSubmit={submit} className="grid sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">Form Template</label>
            <select
              className="w-full border rounded-md px-3 py-2 text-sm bg-white"
              value={formId}
              onChange={(e) => setFormId(Number(e.target.value))}
            >
              {forms.length === 0 && <option value="">No forms available</option>}
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title} ({f.form_type === 1 ? '2D' : '1D'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Sheet No.</label>
            <input
              className="w-full border rounded-md px-3 py-2 text-sm"
              placeholder="LOG-002"
              value={sheetNo}
              onChange={(e) => setSheetNo(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Target Date</label>
            <input
              type="date"
              className="w-full border rounded-md px-3 py-2 text-sm"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Shift</label>
            <select
              className="w-full border rounded-md px-3 py-2 text-sm bg-white"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Night</option>
            </select>
          </div>
          <div className="sm:col-span-5">
            {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 text-white rounded-md px-5 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Creating…' : 'Create Log Sheet'}
            </button>
          </div>
        </form>
      </section>

      {/* Sheet list */}
      <section>
        <h2 className="text-base font-semibold mb-4">Log Sheets</h2>
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Sheet No.</th>
                <th className="text-left px-4 py-3">Form</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Shift</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {sheets.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                    No log sheets yet.
                  </td>
                </tr>
              )}
              {sheets.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="px-4 py-3 font-medium">{s.sheet_no}</td>
                  <td className="px-4 py-3">{s.form_title}</td>
                  <td className="px-4 py-3">{s.target_date || '—'}</td>
                  <td className="px-4 py-3">{s.shift || '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        s.status === 'Approved'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => onOpenSheet(s.id)}
                      className="text-indigo-600 hover:underline text-sm font-medium"
                    >
                      Open →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
