import { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { useStudy } from '../store/useStudyStore';

const BUDGETS: Array<15 | 20 | 30 | 45> = [15, 20, 30, 45];

export default function Settings() {
  const { state, updatePreferences, exportData, importData, resetProgress } = useStudy();
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudprep-clf-c02-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({ kind: 'ok', text: 'Backup downloaded.' });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importData(String(reader.result ?? ''));
      setStatus(
        res.ok
          ? { kind: 'ok', text: 'Backup restored successfully.' }
          : { kind: 'err', text: res.error ?? 'Import failed.' },
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-secondary mt-1">
          Configure your study schedule, appearance, and local data backup.
        </p>
      </div>

      {/* Study profile */}
      <section className="surface rounded-2xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-primary">Study plan</h2>

        <div>
          <label htmlFor="s-name" className="block text-xs font-medium text-secondary mb-1.5">
            Display name
          </label>
          <input
            id="s-name"
            type="text"
            value={state.preferences.learnerName}
            onChange={(e) => updatePreferences({ learnerName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <label htmlFor="s-date" className="block text-xs font-medium text-secondary mb-1.5">
            Target exam date
          </label>
          <input
            id="s-date"
            type="date"
            value={state.preferences.examDate ?? ''}
            onChange={(e) => updatePreferences({ examDate: e.target.value || null })}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
        </div>

        <div>
          <div className="text-xs font-medium text-secondary mb-2">Daily session length</div>
          <div className="grid grid-cols-4 gap-2">
            {BUDGETS.map((m) => (
              <button
                key={m}
                onClick={() => updatePreferences({ dailyMinutes: m })}
                className="py-2 rounded-lg text-sm font-semibold border font-mono-num transition-colors"
                style={{
                  borderColor:
                    state.preferences.dailyMinutes === m ? 'var(--accent)' : 'var(--border)',
                  backgroundColor:
                    state.preferences.dailyMinutes === m
                      ? 'var(--accent-soft)'
                      : 'var(--surface-raised)',
                  color:
                    state.preferences.dailyMinutes === m
                      ? 'var(--accent-bright)'
                      : 'var(--text)',
                }}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="surface rounded-2xl p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-primary">Theme</h2>
          <p className="text-xs text-muted mt-0.5">Switch between dark slate and crisp light surfaces.</p>
        </div>
        <button
          onClick={() =>
            updatePreferences({ theme: state.preferences.theme === 'dark' ? 'light' : 'dark' })
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-line text-primary"
        >
          {state.preferences.theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="w-4 h-4" />
              Dark mode
            </>
          )}
        </button>
      </section>

      {/* Backup */}
      <section className="surface rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-primary">Local storage backup</h2>
          <p className="text-xs text-muted mt-0.5">
            Progress lives in your browser’s localStorage. Export JSON to move devices or keep a snapshot.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border border-line text-primary hover:border-[var(--accent)]"
          >
            <Download className="w-4 h-4" />
            Export JSON backup
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-line text-secondary hover:text-primary"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImport}
          />
        </div>
        {status && (
          <p
            className="text-xs"
            style={{ color: status.kind === 'ok' ? 'var(--pass)' : 'var(--gap)' }}
          >
            {status.text}
          </p>
        )}
      </section>

      {/* Danger zone */}
      <section className="surface rounded-2xl p-6 space-y-3" style={{ borderColor: 'var(--gap-soft)' }}>
        <h2 className="text-sm font-semibold text-primary">Reset progress</h2>
        <p className="text-xs text-muted">
          Clears all quiz attempts, flashcard scheduling, mastered lessons, and exam history.
        </p>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border"
            style={{ borderColor: 'var(--gap)', color: 'var(--gap)' }}
          >
            <RotateCcw className="w-4 h-4" />
            Reset all data
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--gap)' }}
            >
              Confirm permanent reset
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 text-sm text-secondary hover:text-primary"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
