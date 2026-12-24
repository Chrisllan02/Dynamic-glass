import { DEFAULT_SETTINGS, DEFAULT_TIMER, KEYS } from './contract';
import type { Agenda, IslandMessage, IslandSettings, MediaState, TimerState } from './contract';

export { remainingMs } from './timer';
export { dateKey, nextItem } from './agenda';

export interface IslandSnapshot {
  ready: boolean;
  settings: IslandSettings;
  timer: TimerState;
  agenda: Agenda;
  media: MediaState | null;
}

export function mergeSettings(stored: unknown): IslandSettings {
  const value = (typeof stored === 'object' && stored !== null ? stored : {}) as Partial<IslandSettings>;
  return {
    ...DEFAULT_SETTINGS,
    ...value,
    hiddenSites: Array.isArray(value.hiddenSites) ? [...new Set(value.hiddenSites)] : [],
    activities: { ...DEFAULT_SETTINGS.activities, ...value.activities },
  };
}

export function subscribeIsland(listener: (snapshot: IslandSnapshot) => void): () => void {
  let snapshot: IslandSnapshot = {
    ready: false,
    settings: mergeSettings(null),
    timer: DEFAULT_TIMER,
    agenda: {},
    media: null,
  };
  let active = true;
  const changed = new Set<string>();

  const apply = (key: string, value: unknown) => {
    if (key === KEYS.settings) snapshot = { ...snapshot, settings: mergeSettings(value) };
    else if (key === KEYS.timer) snapshot = { ...snapshot, timer: (value as TimerState) ?? DEFAULT_TIMER };
    else if (key === KEYS.agenda) snapshot = { ...snapshot, agenda: (value as Agenda) ?? {} };
    else if (key === KEYS.media) snapshot = { ...snapshot, media: (value as MediaState) ?? null };
  };

  const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== 'local' && area !== 'session') return;
    let touched = false;
    for (const [key, change] of Object.entries(changes)) {
      if (!(Object.values(KEYS) as string[]).includes(key)) continue;
      changed.add(key);
      apply(key, change.newValue);
      touched = true;
    }
    if (touched && active && snapshot.ready) listener(snapshot);
  };

  const load = async () => {
    const read = async (area: 'local' | 'session', keys: string[]): Promise<Record<string, unknown>> => {
      try {
        return await chrome.storage[area].get(keys);
      } catch {
        return {};
      }
    };
    const [local, session] = await Promise.all([
      read('local', [KEYS.settings, KEYS.timer, KEYS.agenda]),
      read('session', [KEYS.media]),
    ]);
    if (!active) return;
    for (const [key, value] of Object.entries({ ...local, ...session })) {
      if (!changed.has(key)) apply(key, value);
    }
    snapshot = { ...snapshot, ready: true };
    listener(snapshot);
  };

  try {
    chrome.storage.onChanged.addListener(onChanged);
    void load();
  } catch {
    active = false;
  }

  return () => {
    active = false;
    try {
      chrome.storage.onChanged.removeListener(onChanged);
    } catch {
      return;
    }
  };
}

export async function send(message: IslandMessage): Promise<{ ok: boolean }> {
  try {
    if (!chrome.runtime?.id) return { ok: false };
    const reply: unknown = await chrome.runtime.sendMessage(message);
    return { ok: (reply as { ok?: unknown } | undefined)?.ok === true };
  } catch {
    return { ok: false };
  }
}
