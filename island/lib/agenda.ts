import type { Agenda, AgendaItem } from './contract';

export const MAX_TITLE = 120;
export const MAX_ITEMS_PER_DAY = 50;
export const MAX_DAYS = 400;

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function sortByTime(items: AgendaItem[]): AgendaItem[] {
  return [...items].sort((a, b) => {
    if (a.time === b.time) return 0;
    if (a.time === null) return 1;
    if (b.time === null) return -1;
    return a.time < b.time ? -1 : 1;
  });
}

export function add(agenda: Agenda, date: string, id: string, title: string, time: string | null): Agenda {
  const clean = title.trim().slice(0, MAX_TITLE).trim();
  if (!clean) return agenda;
  const items = agenda[date] ?? [];
  if (items.length >= MAX_ITEMS_PER_DAY) return agenda;
  if (!agenda[date] && Object.keys(agenda).length >= MAX_DAYS) return agenda;
  return { ...agenda, [date]: sortByTime([...items, { id, title: clean, time, completed: false }]) };
}

export function toggleItem(agenda: Agenda, date: string, id: string): Agenda {
  const items = agenda[date];
  if (!items) return agenda;
  return { ...agenda, [date]: items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)) };
}

export function remove(agenda: Agenda, date: string, id: string): Agenda {
  const items = agenda[date];
  if (!items) return agenda;
  const left = items.filter((item) => item.id !== id);
  const next = { ...agenda };
  if (left.length) next[date] = left;
  else delete next[date];
  return next;
}

export function nextItem(agenda: Agenda, now: Date): { item: AgendaItem; startsInMs: number } | null {
  for (const item of sortByTime(agenda[dateKey(now)] ?? [])) {
    if (item.completed || item.time === null) continue;
    const [hours, minutes] = item.time.split(':').map(Number);
    const start = new Date(now);
    start.setHours(hours, minutes, 0, 0);
    const startsInMs = start.getTime() - now.getTime();
    if (startsInMs > -60000) return { item, startsInMs };
  }
  return null;
}
