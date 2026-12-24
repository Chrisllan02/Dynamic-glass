import React, { useState } from 'react';
import type { Agenda } from '../lib/contract';
import { dateKey, send } from '../lib/store';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon } from './icons';
import { IconButton, Private, ViewHeader } from './parts';
import { PrivateFrame } from './PrivateFrame';

const WEEK = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const dayFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const field = 'h-8 rounded-lg border-0 bg-white/10 px-2 text-[12px] text-white placeholder:text-white/70';

export const AgendaView: React.FC<{ agenda: Agenda; onBack: () => void }> = ({ agenda, onBack }) => {
  const [selected, setSelected] = useState(() => new Date());
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [full, setFull] = useState(false);
  const today = dateKey(new Date());
  const key = dateKey(selected);
  const items = [...(agenda[key] ?? [])].sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
  const year = month.getFullYear();
  const index = month.getMonth();
  const blanks = month.getDay();
  const total = new Date(year, index + 1, 0).getDate();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const result = await send({ type: 'agenda/add', date: key, title: clean.slice(0, 120), time: time || null });
    setFull(!result.ok);
    if (result.ok) {
      setTitle('');
      setTime('');
    }
  };

  return (
    <div className="w-[320px] max-w-full p-4">
      <ViewHeader title="Agenda" onBack={onBack} />
      <div className="flex items-center justify-between">
        <IconButton label="Mês anterior" onClick={() => setMonth(new Date(year, index - 1, 1))}><ChevronLeftIcon size={16} /></IconButton>
        <span aria-live="polite" className="text-[12px] font-semibold first-letter:uppercase">{monthFormat.format(month)}</span>
        <IconButton label="Próximo mês" onClick={() => setMonth(new Date(year, index + 1, 1))}><ChevronRightIcon size={16} /></IconButton>
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center text-[11px] text-white/70" aria-hidden="true">
        {WEEK.map((day, position) => <span key={position}>{day}</span>)}
      </div>
      <div className="grid grid-cols-7 justify-items-center">
        {Array.from({ length: blanks }, (_, position) => <span key={`blank-${position}`} />)}
        {Array.from({ length: total }, (_, position) => {
          const date = new Date(year, index, position + 1);
          const current = dateKey(date);
          const isSelected = current === key;
          const has = (agenda[current]?.length ?? 0) > 0;
          return (
            <button
              key={current}
              type="button"
              onClick={() => {
                setSelected(date);
                setFull(false);
              }}
              aria-label={`${dayFormat.format(date)}${has ? ', com itens' : ''}`}
              aria-pressed={isSelected}
              aria-current={current === today ? 'date' : undefined}
              className={`dg-touch relative h-8 w-8 rounded-full text-[12px] tabular-nums ${isSelected ? 'bg-white font-bold text-black' : current === today ? 'font-bold text-cyan-300 ring-1 ring-inset ring-cyan-300' : 'text-white/80 hover:bg-white/10'}`}
            >
              {position + 1}
              {has && <span aria-hidden="true" className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${isSelected ? 'bg-black' : 'bg-cyan-300'}`} />}
            </button>
          );
        })}
      </div>
      <ul className="dg-scroll mt-2 max-h-[120px] overflow-y-auto">
        {items.map(item => (
          <li key={item.id} className="flex items-center gap-2 py-0.5">
            <IconButton label={`${item.completed ? 'Reabrir' : 'Concluir'}: ${item.title}`} aria-pressed={item.completed} onClick={() => void send({ type: 'agenda/toggle', date: key, id: item.id })} className={item.completed ? '!bg-cyan-300 !text-black' : ''}>
              <CheckIcon size={14} />
            </IconButton>
            <span className={`min-w-0 flex-1 break-words text-[12px] ${item.completed ? 'text-white/70 line-through' : ''}`}>
              {item.time && <Private text={item.time} className="mr-2 tabular-nums text-cyan-300" />}
              <Private text={item.title} />
            </span>
            <IconButton label={`Excluir: ${item.title}`} onClick={() => void send({ type: 'agenda/remove', date: key, id: item.id })}>
              <TrashIcon size={14} />
            </IconButton>
          </li>
        ))}
      </ul>
      {!items.length && <p className="py-2 text-center text-[12px] text-white/70">Nada marcado neste dia.</p>}
      <PrivateFrame title="Novo item da agenda" height={80} className="-mx-1 -mb-1 mt-1 w-[calc(100%+8px)]">
        <div className="dg-root p-1">
          <form onSubmit={submit} className="flex flex-wrap gap-2">
            <input type="text" value={title} maxLength={120} onChange={event => {
              setTitle(event.target.value);
              setFull(false);
            }} placeholder="Novo item" aria-label="Título do item" className={`${field} w-full`} />
            <input type="time" value={time} onChange={event => {
              setTime(event.target.value);
              setFull(false);
            }} aria-label="Horário (opcional)" className={`${field} flex-1`} />
            <button type="submit" disabled={!title.trim()} className="flex h-8 items-center gap-1 rounded-lg bg-white px-3 text-[12px] font-semibold text-black disabled:bg-white/20 disabled:text-white/70">
              <PlusIcon size={14} />
              Adicionar
            </button>
          </form>
        </div>
      </PrivateFrame>
      {full && <p role="status" className="mt-2 text-center text-[12px] text-white/80">Não foi possível adicionar. Este dia já está cheio.</p>}
    </div>
  );
};
