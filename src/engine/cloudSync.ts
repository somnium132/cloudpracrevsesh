import type { StudyState } from '../types/study';

export interface SupabaseSyncConfig {
  url: string;
  anonKey: string;
  profileId: string;
}

export const SUPABASE_SETUP_SQL = `create table if not exists public.study_backups (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter table public.study_backups enable row level security;
create policy "open_by_id" on public.study_backups
  for all using (true) with check (true);`;

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export async function pushStateToSupabase(
  config: SupabaseSyncConfig,
  state: StudyState,
): Promise<{ updatedAt: string }> {
  const baseUrl = normalizeUrl(config.url);
  if (!baseUrl || !config.anonKey.trim() || !config.profileId.trim()) {
    throw new Error('Fill in Supabase URL, anon key, and sync ID first.');
  }
  const updatedAt = new Date().toISOString();
  const res = await fetch(`${baseUrl}/rest/v1/study_backups`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.anonKey.trim(),
      Authorization: `Bearer ${config.anonKey.trim()}`,
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: config.profileId.trim(),
      payload: state,
      updated_at: updatedAt,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Push failed (${res.status}). ${text.slice(0, 140)}`);
  }
  return { updatedAt };
}

export async function pullStateFromSupabase(
  config: SupabaseSyncConfig,
): Promise<{ state: StudyState; updatedAt: string }> {
  const baseUrl = normalizeUrl(config.url);
  if (!baseUrl || !config.anonKey.trim() || !config.profileId.trim()) {
    throw new Error('Fill in Supabase URL, anon key, and sync ID first.');
  }
  const res = await fetch(
    `${baseUrl}/rest/v1/study_backups?id=eq.${encodeURIComponent(config.profileId.trim())}&select=payload,updated_at`,
    {
      headers: {
        apikey: config.anonKey.trim(),
        Authorization: `Bearer ${config.anonKey.trim()}`,
      },
    },
  );
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Pull failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const rows = (await res.json()) as Array<{ payload: StudyState; updated_at: string }>;
  if (!rows.length || !rows[0].payload) {
    throw new Error(`No cloud backup found for sync ID "${config.profileId.trim()}".`);
  }
  return { state: rows[0].payload, updatedAt: rows[0].updated_at };
}
