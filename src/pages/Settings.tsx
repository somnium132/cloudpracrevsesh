import { useRef, useState } from 'react';
import { Cloud, Copy, Download, Moon, RotateCcw, Sparkles, Sun, Upload } from 'lucide-react';
import {
  pullStateFromSupabase,
  pushStateToSupabase,
  SUPABASE_SETUP_SQL,
} from '../engine/cloudSync';
import { useStudy } from '../store/useStudyStore';

const BUDGETS: Array<15 | 20 | 30 | 45> = [15, 20, 30, 45];

export default function Settings() {
  const { state, updatePreferences, exportData, importData, resetProgress } = useStudy();
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [syncStatus, setSyncStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCloudPush = async () => {
    setSyncBusy(true);
    setSyncStatus(null);
    try {
      const { updatedAt } = await pushStateToSupabase(
        {
          url: state.preferences.supabaseUrl ?? '',
          anonKey: state.preferences.supabaseAnonKey ?? '',
          profileId: state.preferences.supabaseSyncId ?? '',
        },
        state,
      );
      updatePreferences({ lastSyncedAt: updatedAt });
      setSyncStatus({ kind: 'ok', text: `Pushed snapshot to cloud (${updatedAt.slice(11, 19)} UTC).` });
    } catch (err) {
      setSyncStatus({ kind: 'err', text: err instanceof Error ? err.message : 'Cloud push failed.' });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleCloudPull = async () => {
    setSyncBusy(true);
    setSyncStatus(null);
    try {
      const { state: remoteState, updatedAt } = await pullStateFromSupabase({
        url: state.preferences.supabaseUrl ?? '',
        anonKey: state.preferences.supabaseAnonKey ?? '',
        profileId: state.preferences.supabaseSyncId ?? '',
      });
      const res = importData(JSON.stringify(remoteState));
      if (!res.ok) throw new Error(res.error ?? 'Could not restore cloud snapshot.');
      updatePreferences({ lastSyncedAt: updatedAt });
      setSyncStatus({ kind: 'ok', text: `Pulled snapshot from cloud (${updatedAt.slice(0, 10)}).` });
    } catch (err) {
      setSyncStatus({ kind: 'err', text: err instanceof Error ? err.message : 'Cloud pull failed.' });
    } finally {
      setSyncBusy(false);
    }
  };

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

      {/* Optional BYO AI Tutor Key */}
      <section className="surface rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="text-sm font-semibold text-primary">AI Tutor (BYO API Key · Optional)</h2>
            <p className="text-xs text-muted mt-0.5">
              Stored only in your browser. Unlocks an “Explain differently” button on reviewed questions using your own Gemini or OpenAI key.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['gemini', 'openai'] as const).map((p) => {
            const active = (state.preferences.aiProvider ?? 'gemini') === p;
            return (
              <button
                key={p}
                onClick={() => updatePreferences({ aiProvider: p })}
                className="py-2 rounded-lg text-xs font-semibold border capitalize transition-colors"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-raised)',
                  color: active ? 'var(--accent-bright)' : 'var(--text-secondary)',
                }}
              >
                {p === 'gemini' ? 'Google Gemini' : 'OpenAI (GPT-4o mini)'}
              </button>
            );
          })}
        </div>

        <div>
          <label htmlFor="s-aikey" className="block text-xs font-medium text-secondary mb-1.5">
            API key
          </label>
          <input
            id="s-aikey"
            type="password"
            autoComplete="off"
            value={state.preferences.aiApiKeyPlaceholder ?? ''}
            onChange={(e) => updatePreferences({ aiApiKeyPlaceholder: e.target.value })}
            placeholder={(state.preferences.aiProvider ?? 'gemini') === 'gemini' ? 'AIza...' : 'sk-...'}
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
        </div>
      </section>

      {/* Optional Supabase Cloud Sync */}
      <section className="surface rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <Cloud className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--info)' }} />
          <div>
            <h2 className="text-sm font-semibold text-primary">Cloud Sync (Supabase · Optional)</h2>
            <p className="text-xs text-muted mt-0.5">
              Sync progress across phone and laptop using your own free Supabase project. Leave blank to stay local-only.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <input
            type="url"
            value={state.preferences.supabaseUrl ?? ''}
            onChange={(e) => updatePreferences({ supabaseUrl: e.target.value })}
            placeholder="https://your-project.supabase.co"
            aria-label="Supabase project URL"
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
          <input
            type="password"
            autoComplete="off"
            value={state.preferences.supabaseAnonKey ?? ''}
            onChange={(e) => updatePreferences({ supabaseAnonKey: e.target.value })}
            placeholder="Supabase anon public key"
            aria-label="Supabase anon key"
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
          <input
            type="text"
            value={state.preferences.supabaseSyncId ?? ''}
            onChange={(e) => updatePreferences({ supabaseSyncId: e.target.value })}
            placeholder="Sync ID (e.g. kier-clf-c02)"
            aria-label="Cloud sync profile ID"
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-primary font-mono-num"
            style={{ backgroundColor: 'var(--surface-raised)', borderColor: 'var(--border)' }}
          />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleCloudPush}
            disabled={syncBusy}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-line text-primary hover:border-[var(--accent)] disabled:opacity-50"
          >
            Push to cloud
          </button>
          <button
            onClick={handleCloudPull}
            disabled={syncBusy}
            className="px-4 py-2 rounded-lg text-xs font-medium border border-line text-secondary hover:text-primary disabled:opacity-50"
          >
            Pull from cloud
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(SUPABASE_SETUP_SQL).catch(() => {});
              setSyncStatus({ kind: 'ok', text: 'Table SQL copied to clipboard.' });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-muted hover:text-primary ml-auto"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy table SQL
          </button>
        </div>

        {syncStatus && (
          <p
            className="text-xs"
            style={{ color: syncStatus.kind === 'ok' ? 'var(--pass)' : 'var(--gap)' }}
          >
            {syncStatus.text}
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
