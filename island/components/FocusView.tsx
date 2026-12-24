import React, { useState } from 'react';
import type { TimerState, TimerStatus } from '../lib/contract';
import { send } from '../lib/store';
import { PauseIcon, PlayIcon, ResetIcon } from './icons';
import { IconButton, Private, ViewHeader, formatClock } from './parts';

const LABELS: Record<TimerStatus, string> = { idle: 'pronto', running: 'focando', paused: 'pausado', finished: 'concluído' };
const RADIUS = 54;
const LENGTH = 2 * Math.PI * RADIUS;
const chip = 'dg-touch h-8 rounded-full bg-white/10 px-3 text-[12px] font-semibold text-white/80 hover:bg-white/20 hover:text-white';

export const FocusView: React.FC<{ timer: TimerState; status: TimerStatus; left: number; onBack: () => void }> = ({ timer, status, left, onBack }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const progress = timer.durationMs > 0 ? Math.min(1, Math.max(0, left / timer.durationMs)) : 0;
  const clock = formatClock(Math.ceil(left / 1000));
  const commit = () => {
    const minutes = Math.round(Number(draft));
    if (draft && Number.isFinite(minutes) && minutes >= 1) void send({ type: 'timer/set', minutes: Math.min(minutes, 999) });
    setDraft(null);
  };
  return (
    <div className="w-[340px] max-w-full p-4">
      <ViewHeader title="Foco" onBack={onBack}>
        <Private text={LABELS[status]} className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300" />
      </ViewHeader>
      <div className="flex items-center gap-4">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="dg-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" />
            <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="url(#dg-ring)" strokeWidth="8" strokeLinecap="round" strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - progress)} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {draft === null ? (
              <button type="button" aria-label={`Tempo restante ${clock}. Digitar os minutos`} onClick={() => setDraft(String(Math.round(timer.durationMs / 60000)))} className="h-10 rounded-xl px-2 text-[24px] font-bold tabular-nums hover:bg-white/10">
                <Private text={clock} />
              </button>
            ) : (
              <input
                autoFocus
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={draft}
                aria-label="Minutos"
                onFocus={event => event.target.select()}
                onChange={event => setDraft(event.target.value.replace(/\D/g, ''))}
                onBlur={commit}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    commit();
                  }
                }}
                className="h-10 w-20 rounded-xl border-0 bg-white/10 text-center text-[24px] font-bold tabular-nums text-white"
              />
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center gap-3">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Menos 5 minutos" onClick={() => void send({ type: 'timer/adjust', minutes: -5 })} className={chip}>-5</button>
            <IconButton label={status === 'running' ? 'Pausar' : 'Iniciar'} onClick={() => void send({ type: 'timer/toggle' })} className="!h-11 !w-11 !bg-white !text-black">
              {status === 'running' ? <PauseIcon /> : <PlayIcon />}
            </IconButton>
            <button type="button" aria-label="Mais 5 minutos" onClick={() => void send({ type: 'timer/adjust', minutes: 5 })} className={chip}>+5</button>
          </div>
          <IconButton label="Zerar o tempo" onClick={() => void send({ type: 'timer/reset' })}>
            <ResetIcon size={16} />
          </IconButton>
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        {[15, 25, 50].map(minutes => (
          <button key={minutes} type="button" onClick={() => void send({ type: 'timer/set', minutes })} className={chip}>{minutes} min</button>
        ))}
      </div>
    </div>
  );
};
