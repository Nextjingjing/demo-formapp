import { useState } from 'react';
import FormsPage from './pages/FormsPage';
import SheetsPage from './pages/SheetsPage';
import LogEntryPage from './pages/LogEntryPage';

type View =
  | { name: 'forms' }
  | { name: 'sheets' }
  | { name: 'entry'; sheetId: number };

export default function App() {
  const [view, setView] = useState<View>({ name: 'sheets' });

  const navBtn = (active: boolean) =>
    `px-4 py-2 rounded-md text-sm font-medium transition ${
      active
        ? 'bg-indigo-600 text-white'
        : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-6">
          <h1 className="text-lg font-bold text-indigo-700">
            📋 Dynamic Log Sheets
          </h1>
          <nav className="flex gap-1">
            <button
              className={navBtn(view.name === 'sheets' || view.name === 'entry')}
              onClick={() => setView({ name: 'sheets' })}
            >
              Log Sheets
            </button>
            <button
              className={navBtn(view.name === 'forms')}
              onClick={() => setView({ name: 'forms' })}
            >
              Form Templates
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {view.name === 'forms' && <FormsPage />}
        {view.name === 'sheets' && (
          <SheetsPage
            onOpenSheet={(sheetId) => setView({ name: 'entry', sheetId })}
          />
        )}
        {view.name === 'entry' && (
          <LogEntryPage
            sheetId={view.sheetId}
            onBack={() => setView({ name: 'sheets' })}
          />
        )}
      </main>
    </div>
  );
}
