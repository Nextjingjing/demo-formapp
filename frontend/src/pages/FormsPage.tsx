import { useEffect, useState } from 'react';
import { api } from '../api';
import { FormWithColumns } from '../types';
import { useToast } from '../components/Toast';

const DATA_TYPES = ['string', 'number', 'boolean'];

interface DraftColumn {
  column_name: string;
  data_type: string;
}

export default function FormsPage() {
  const toast = useToast();
  const [forms, setForms] = useState<FormWithColumns[]>([]);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [formType, setFormType] = useState(0);
  const [columns, setColumns] = useState<DraftColumn[]>([
    { column_name: '', data_type: 'string' },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.listForms().then(setForms).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const updateColumn = (i: number, patch: Partial<DraftColumn>) =>
    setColumns((cols) => cols.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const addColumn = () =>
    setColumns((cols) => [...cols, { column_name: '', data_type: 'string' }]);

  const removeColumn = (i: number) =>
    setColumns((cols) => cols.filter((_, idx) => idx !== i));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validColumns = columns.filter((c) => c.column_name.trim() !== '');
    if (!title.trim() || !code.trim()) {
      setError('Title and Code are required.');
      return;
    }
    if (validColumns.length === 0) {
      setError('Add at least one column.');
      return;
    }
    setSaving(true);
    try {
      await api.createForm({ title, code, form_type: formType, columns: validColumns });
      setTitle('');
      setCode('');
      setFormType(0);
      setColumns([{ column_name: '', data_type: 'string' }]);
      await load();
      toast('success', `Form "${title}" created`);
    } catch (err: any) {
      setError(err.message);
      toast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-8">
      {/* Create form */}
      <section className="bg-white rounded-lg border shadow-sm p-6">
        <h2 className="text-base font-semibold mb-4">Create a Form Template</h2>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              className="w-full border rounded-md px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Temperature Log"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Code</label>
            <input
              className="w-full border rounded-md px-3 py-2 text-sm"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. TEMP-LOG"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Form Type</label>
            <select
              className="w-full border rounded-md px-3 py-2 text-sm bg-white"
              value={formType}
              onChange={(e) => setFormType(Number(e.target.value))}
            >
              <option value={0}>0: 1D Type (No Approve button)</option>
              <option value={1}>1: 2D Type (Has Approve button)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium">Columns</label>
              <button
                type="button"
                onClick={addColumn}
                className="text-xs text-indigo-600 hover:underline"
              >
                + Add Column
              </button>
            </div>
            <div className="space-y-2">
              {columns.map((col, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className="flex-1 border rounded-md px-3 py-2 text-sm"
                    placeholder={`Column ${i + 1} name`}
                    value={col.column_name}
                    onChange={(e) => updateColumn(i, { column_name: e.target.value })}
                  />
                  <select
                    className="border rounded-md px-2 py-2 text-sm bg-white"
                    value={col.data_type}
                    onChange={(e) => updateColumn(i, { data_type: e.target.value })}
                  >
                    {DATA_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {columns.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeColumn(i)}
                      className="px-2 text-gray-400 hover:text-red-500"
                      title="Remove"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Create Form'}
          </button>
        </form>
      </section>

      {/* Existing forms */}
      <section>
        <h2 className="text-base font-semibold mb-4">Form Templates</h2>
        <div className="space-y-3">
          {forms.length === 0 && (
            <p className="text-sm text-gray-500">No forms yet.</p>
          )}
          {forms.map((form) => (
            <div key={form.id} className="bg-white rounded-lg border shadow-sm p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{form.title}</p>
                  <p className="text-xs text-gray-500">{form.code}</p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    form.form_type === 1
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {form.form_type === 1 ? '2D · Approvable' : '1D'}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {form.columns.map((c) => (
                  <span
                    key={c.id}
                    className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded"
                  >
                    {c.column_name} · {c.data_type}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
