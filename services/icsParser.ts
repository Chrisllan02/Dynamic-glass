import type { CalendarEvent } from '../types';

export const MAX_ICS_BYTES = 1024 * 1024;
export const MAX_ICS_EVENTS = 2000;

export type EventMap = Record<string, CalendarEvent[]>;

const pad = (n: number) => String(n).padStart(2, '0');

const unescapeText = (value: string) =>
  value.replace(/\\([\\;,nN])/g, (_, c) => (c === 'n' || c === 'N' ? ' ' : c)).trim().slice(0, 200);

const zoneOffset = (utc: number, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(new Date(utc));
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - utc;
};

const parseStart = (value: string, params: string): { date: string; time?: string } | null => {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = [1, 2, 3, 4, 5].map(i => Number(m[i] ?? 0));
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || h > 23 || mi > 59) return null;
  if (m[4] === undefined) return { date: `${m[1]}-${m[2]}-${m[3]}` };
  let instant: number | null = null;
  const naive = Date.UTC(y, mo - 1, d, h, mi);
  if (m[7]) instant = naive;
  else {
    const tz = /TZID="?([^;:"]+)"?/i.exec(params)?.[1];
    if (tz) {
      try {
        const first = naive - zoneOffset(naive, tz);
        instant = naive - zoneOffset(first, tz);
      } catch {
        instant = null;
      }
    }
  }
  const local = instant === null ? new Date(y, mo - 1, d, h, mi) : new Date(instant);
  return {
    date: `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}`,
    time: `${pad(local.getHours())}:${pad(local.getMinutes())}`
  };
};

export const parseIcs = (text: string): { events: CalendarEvent[]; repeated: number } => {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events: CalendarEvent[] = [];
  const seen = new Set<string>();
  let current: { title?: string; start?: { date: string; time?: string } } | null = null;
  let nested = 0;
  let repeats = false;
  let repeated = 0;
  for (const line of lines) {
    const upper = line.trim().toUpperCase();
    if (upper === 'BEGIN:VEVENT') { current = {}; nested = 0; repeats = false; continue; }
    if (!current) continue;
    if (upper.startsWith('BEGIN:')) { nested++; continue; }
    if (upper === 'END:VEVENT') {
      const { title, start } = current;
      current = null;
      if (!title || !start) continue;
      const key = JSON.stringify([title, start.date, start.time ?? '']);
      if (seen.has(key)) continue;
      seen.add(key);
      events.push({ id: `ics-${events.length}-${start.date}-${start.time ?? ''}-${Date.now()}`, title, ...start, completed: false });
      if (repeats) repeated++;
      if (events.length >= MAX_ICS_EVENTS) break;
      continue;
    }
    if (upper.startsWith('END:')) { nested--; continue; }
    if (nested > 0) continue;
    const m = /^([A-Za-z-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:]*))*):(.*)$/.exec(line);
    if (!m) continue;
    const name = m[1].toUpperCase();
    if (name === 'RRULE') repeats = true;
    if (name === 'SUMMARY') current.title = unescapeText(m[3]);
    if (name === 'DTSTART') current.start = parseStart(m[3], m[2]) ?? undefined;
  }
  return { events, repeated };
};

export const mergeEvents = (existing: EventMap, incoming: CalendarEvent[]): { events: EventMap; added: number } => {
  const events: EventMap = { ...existing };
  let added = 0;
  for (const event of incoming) {
    const list = events[event.date] ?? [];
    if (list.some(e => e.title === event.title && (e.time ?? '') === (event.time ?? ''))) continue;
    events[event.date] = [...list, event];
    added++;
  }
  return { events, added };
};
