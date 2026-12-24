import { DEFAULT_TIMER, KEYS } from './lib/contract';
import type { Agenda, IslandMessage, MediaState, TabMessage, TimerState } from './lib/contract';
import * as timers from './lib/timer';
import * as agendas from './lib/agenda';
import { mergeSettings } from './lib/store';
import { parseMessage } from './lib/validate';

const TIMER_ALARM = 'island-timer';
const BADGE_ALARM = 'island-badge';

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => undefined);
  return run;
}

async function readLocal<T>(key: string): Promise<T | undefined> {
  return (await chrome.storage.local.get(key))[key] as T | undefined;
}

async function readTimer(): Promise<TimerState> {
  return (await readLocal<TimerState>(KEYS.timer)) ?? DEFAULT_TIMER;
}

async function readMedia(): Promise<MediaState | null> {
  return ((await chrome.storage.session.get(KEYS.media))[KEYS.media] as MediaState | undefined) ?? null;
}

async function updateBadge(timer: TimerState): Promise<void> {
  let text = '';
  if (timer.status === 'running') text = String(Math.ceil(timers.remainingMs(timer, Date.now()) / 60000));
  else if (timer.status === 'finished') text = 'Fim';
  await chrome.action?.setBadgeText({ text });
}

async function saveTimer(timer: TimerState): Promise<void> {
  await chrome.storage.local.set({ [KEYS.timer]: timer });
  await chrome.alarms.clear(TIMER_ALARM);
  await chrome.alarms.clear(BADGE_ALARM);
  if (timer.status === 'running' && timer.endsAt !== null) {
    await chrome.alarms.create(TIMER_ALARM, { when: timer.endsAt });
    await chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 1 });
  }
  await updateBadge(timer);
}

const reconcileTimer = () => enqueue(async () => saveTimer(timers.reconcile(await readTimer(), Date.now())));

const tell = (tabId: number, message: TabMessage) =>
  chrome.tabs.sendMessage(tabId, message, { frameId: 0 }).catch(() => undefined);

async function resyncOthers(except: number): Promise<void> {
  for (const tab of await chrome.tabs.query({ discarded: false })) {
    if (tab.id !== undefined && tab.id !== except) void tell(tab.id, { type: 'media/resync' });
  }
}

async function clearMedia(tabId: number): Promise<void> {
  await chrome.storage.session.remove(KEYS.media);
  void resyncOthers(tabId).catch(() => undefined);
}

const clearMediaOfTab = (tabId: number) =>
  enqueue(async () => {
    if ((await readMedia())?.tabId === tabId) await clearMedia(tabId);
  });

async function changeAgenda(change: (agenda: Agenda) => Agenda): Promise<boolean> {
  const before = (await readLocal<Agenda>(KEYS.agenda)) ?? {};
  const after = change(before);
  if (after === before) return false;
  await chrome.storage.local.set({ [KEYS.agenda]: after });
  return true;
}

async function changeSettings(change: (settings: ReturnType<typeof mergeSettings>) => unknown): Promise<void> {
  const current = mergeSettings(await readLocal(KEYS.settings));
  await chrome.storage.local.set({ [KEYS.settings]: mergeSettings(change(current)) });
}

async function handle(message: IslandMessage, sender: chrome.runtime.MessageSender): Promise<boolean> {
  const now = Date.now();
  switch (message.type) {
    case 'timer/toggle':
      await saveTimer(timers.toggle(await readTimer(), now));
      return true;
    case 'timer/reset':
      await saveTimer(timers.reset(await readTimer(), now));
      return true;
    case 'timer/adjust':
      await saveTimer(timers.adjust(await readTimer(), now, message.minutes));
      return true;
    case 'timer/set':
      await saveTimer(timers.setMinutes(await readTimer(), now, message.minutes));
      return true;
    case 'agenda/add':
      return changeAgenda((a) => agendas.add(a, message.date, crypto.randomUUID(), message.title, message.time));
    case 'agenda/toggle':
      return changeAgenda((a) => agendas.toggleItem(a, message.date, message.id));
    case 'agenda/remove':
      return changeAgenda((a) => agendas.remove(a, message.date, message.id));
    case 'settings/patch':
      await changeSettings((s) => ({
        ...s,
        ...message.patch,
        activities: { ...s.activities, ...message.patch.activities },
      }));
      return true;
    case 'site/hide':
      await changeSettings((s) => ({ ...s, hiddenSites: [...s.hiddenSites, message.host].slice(-500) }));
      return true;
    case 'site/show':
      await changeSettings((s) => ({ ...s, hiddenSites: s.hiddenSites.filter((h) => h !== message.host) }));
      return true;
    case 'media/report': {
      const tabId = sender.tab?.id;
      if (tabId === undefined || sender.tab?.incognito) return false;
      const current = await readMedia();
      if (!message.media.isPlaying && current?.tabId !== tabId) return false;
      const state: MediaState = { ...message.media, tabId, updatedAt: now };
      await chrome.storage.session.set({ [KEYS.media]: state });
      return true;
    }
    case 'media/clear': {
      const current = await readMedia();
      if (!current || current.tabId !== sender.tab?.id) return false;
      await clearMedia(current.tabId);
      return true;
    }
    case 'media/command': {
      const current = await readMedia();
      if (!current) return false;
      const perform: TabMessage = { type: 'media/perform', action: message.action, value: message.value };
      try {
        await chrome.tabs.sendMessage(current.tabId, perform, { frameId: 0 });
        return true;
      } catch {
        await clearMedia(current.tabId);
        return false;
      }
    }
    case 'media/open-tab': {
      const current = await readMedia();
      if (!current) return false;
      try {
        const tab = await chrome.tabs.update(current.tabId, { active: true });
        if (tab?.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
        return true;
      } catch {
        await clearMedia(current.tabId);
        return false;
      }
    }
    case 'data/clear':
      await chrome.storage.local.clear();
      await chrome.storage.session.clear();
      await chrome.alarms.clearAll();
      await chrome.action?.setBadgeText({ text: '' });
      return true;
  }
}

void chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' }).catch(() => undefined);

chrome.runtime.onMessage.addListener((raw: unknown, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  const message = parseMessage(raw);
  if (!message) {
    sendResponse({ ok: false });
    return false;
  }
  enqueue(() => handle(message, sender)).then(
    (ok) => sendResponse({ ok }),
    () => sendResponse({ ok: false }),
  );
  return true;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === TIMER_ALARM) void reconcileTimer();
  if (alarm.name === BADGE_ALARM) void enqueue(async () => updateBadge(await readTimer()));
});

chrome.runtime.onStartup.addListener(() => void reconcileTimer());

chrome.runtime.onInstalled.addListener((details) => {
  void reconcileTimer();
  if (details.reason === 'install') void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
});

chrome.tabs.onRemoved.addListener((tabId) => void clearMediaOfTab(tabId));

async function isSameDocument(tabId: number): Promise<boolean> {
  try {
    const ask: TabMessage = { type: 'site/host' };
    return Boolean(await chrome.tabs.sendMessage(tabId, ask, { frameId: 0 }));
  } catch {
    return false;
  }
}

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.audible !== undefined) void tell(tabId, { type: 'media/audible', audible: info.audible });
  if (info.status !== 'loading') return;
  void enqueue(async () => {
    if ((await readMedia())?.tabId !== tabId) return;
    if (!(await isSameDocument(tabId))) await clearMedia(tabId);
  });
});
