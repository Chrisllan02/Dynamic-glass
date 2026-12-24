import React, { useEffect, useState } from 'react';
import { CalendarEvent } from '../../types';
import { storage, STORAGE_KEYS } from '../../services/storageService';
import { uiSounds } from '../../services/soundService';

declare var chrome: any;

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const WEEK_DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const CalendarScreen: React.FC = () => {
  const [events, setEvents] = useState<Record<string, CalendarEvent[]> | null>(null);
  const [text, setText] = useState('');
  const [month, setMonth] = useState(new Date());
  const [selected, setSelected] = useState(new Date());

  useEffect(() => {
    let alive = true;
    storage.get<Record<string, CalendarEvent[]>>(STORAGE_KEYS.CALENDAR_EVENTS).then(all => { if (alive) setEvents(all || {}); });
    const onChange = (changes: any) => {
      if (changes[STORAGE_KEYS.CALENDAR_EVENTS]) setEvents(changes[STORAGE_KEYS.CALENDAR_EVENTS].newValue || {});
    };
    const listens = typeof chrome !== 'undefined' && !!chrome.storage;
    if (listens) chrome.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      if (listens) chrome.storage.onChanged.removeListener(onChange);
    };
  }, []);

  const key = dateKey(selected);
  const dayEvents = events?.[key] || [];

  const saveDay = async (change: (list: CalendarEvent[]) => CalendarEvent[]) => {
    const next = await storage.update<Record<string, CalendarEvent[]>>(STORAGE_KEYS.CALENDAR_EVENTS, fresh => ({ ...fresh, [key]: change(fresh?.[key] || []) }));
    setEvents(next);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!events || !text.trim()) return;
    const event = { id: Date.now().toString(), title: text.trim(), date: key, completed: false };
    saveDay(list => [...list, event]);
    setText('');
    uiSounds.success();
  };

  const toggle = (id: string) => {
    uiSounds.click();
    saveDay(list => list.map(ev => (ev.id === id ? { ...ev, completed: !ev.completed } : ev)));
  };

  const year = month.getFullYear();
  const m = month.getMonth();
  const days = new Date(year, m + 1, 0).getDate();
  const offset = new Date(year, m, 1).getDay();

  return (
    <div className="w-full h-full flex p-5 gap-6 bg-black relative overflow-hidden">
      <div className="w-1/2 flex flex-col justify-center border-r border-white/10 pr-4 pt-6">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => setMonth(new Date(year, m - 1, 1))} aria-label="Mês anterior" className={`w-8 h-8 rounded-full hover:bg-white/10 ${RING}`}>
            <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">chevron_left</span>
          </button>
          <span className="text-xs font-bold uppercase tracking-widest text-white">{MONTHS[m]} <span className="text-white/70">{year}</span></span>
          <button onClick={() => setMonth(new Date(year, m + 1, 1))} aria-label="Próximo mês" className={`w-8 h-8 rounded-full hover:bg-white/10 ${RING}`}>
            <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center justify-items-center">
          {WEEK_DAYS.map((d, i) => <div key={i} className="text-[11px] font-bold text-white/70" aria-hidden="true">{d}</div>)}
          {Array.from({ length: offset }).map((_, i) => <div key={`vazio-${i}`} />)}
          {Array.from({ length: days }).map((_, i) => {
            const date = new Date(year, m, i + 1);
            const k = dateKey(date);
            const isSelected = k === key;
            const isToday = k === dateKey(new Date());
            const hasEvent = !!events?.[k]?.length;
            return (
              <button
                key={k}
                onClick={() => { setSelected(date); uiSounds.click(); }}
                aria-label={`${i + 1} de ${MONTHS[m]}${hasEvent ? ', com eventos' : ''}`}
                aria-pressed={isSelected}
                className={`relative w-7 h-7 rounded-md text-[11px] font-bold flex items-center justify-center ${RING} ${isSelected ? 'bg-blue-600 text-white' : isToday ? 'bg-white/20 text-white border border-white/20' : 'text-white/80 hover:bg-white/10'}`}
              >
                {i + 1}
                {hasEvent && !isSelected && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-blue-400" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex-1 flex flex-col h-full min-w-0 pt-8">
        <span className="mb-2 text-right text-[11px] font-bold text-white/70 uppercase tracking-widest">{selected.getDate()} de {MONTHS[selected.getMonth()]}</span>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 glass-scroll mb-2">
          {dayEvents.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-white/70 gap-1">
              <span className="material-symbols-outlined !text-[20px]" aria-hidden="true">event_note</span>
              <span className="text-[11px]">Sem eventos</span>
            </div>
          ) : dayEvents.map(event => (
            <button
              key={event.id}
              onClick={() => toggle(event.id)}
              aria-pressed={!!event.completed}
              className={`w-full flex items-center gap-2 p-2 rounded-lg text-left bg-white/5 hover:bg-white/10 ${RING}`}
            >
              <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 ${event.completed ? 'bg-blue-500 border-blue-500' : 'border-white/50'}`}>
                {event.completed && <span className="material-symbols-outlined !text-[11px]" aria-hidden="true">check</span>}
              </span>
              <span className={`text-[11px] font-medium truncate flex-1 ${event.completed ? 'line-through text-white/70' : ''}`}>{event.title}</span>
            </button>
          ))}
        </div>
        <form onSubmit={add} className="flex gap-2">
          <input
            type="text"
            aria-label="Novo evento"
            placeholder="Novo evento..."
            value={text}
            onChange={e => setText(e.target.value)}
            className="flex-1 min-w-0 h-8 bg-white/5 border border-white/10 rounded-lg px-2 text-[11px] text-white placeholder-white/70 outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          />
          <button type="submit" aria-label="Adicionar evento" className={`w-8 h-8 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center justify-center flex-shrink-0 ${RING}`}>
            <span className="material-symbols-outlined !text-[14px]" aria-hidden="true">add</span>
          </button>
        </form>
      </div>
    </div>
  );
};
