import React, { useState } from 'react';
import { uiSounds } from '../../services/soundService';

export interface FocusData {
  timeLeft: number;
  isRunning: boolean;
  totalTime: number;
}

export const sendFocusCommand = (type: string, payload?: number) => {
  window.dispatchEvent(new CustomEvent('lumina-command', { detail: { type, payload } }));
};

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

const RADIUS = 54;
const LENGTH = 2 * Math.PI * RADIUS;
const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300';

export const FocusScreen: React.FC<{ focus: FocusData }> = ({ focus }) => {
  const [editing, setEditing] = useState(false);
  const [minutes, setMinutes] = useState('');
  const offset = LENGTH - (focus.timeLeft / (focus.totalTime || 1)) * LENGTH;

  const submit = () => {
    const mins = parseInt(minutes, 10);
    if (mins > 0) sendFocusCommand('timer-set', Math.min(999, mins));
    setEditing(false);
  };

  return (
    <div className="w-full h-full flex items-center p-6 gap-8 bg-black justify-center">
      <div className="relative w-36 h-36 flex-shrink-0 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle cx="72" cy="72" r={RADIUS} stroke="rgba(255,255,255,0.08)" strokeWidth="4" fill="transparent" />
          <circle cx="72" cy="72" r={RADIUS} stroke="url(#timer-gradient)" strokeWidth="4" fill="transparent" strokeDasharray={LENGTH} strokeDashoffset={offset} strokeLinecap="round" className="transition-all duration-1000 ease-linear motion-reduce:transition-none" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {editing ? (
            <input
              type="number"
              autoFocus
              aria-label="Minutos de foco"
              value={minutes}
              onChange={e => setMinutes(e.target.value)}
              onBlur={submit}
              onKeyDown={e => e.key === 'Enter' && submit()}
              className="w-16 bg-transparent text-3xl font-black text-center text-white outline-none border-b border-white/50"
              placeholder="mm"
            />
          ) : (
            <button
              onClick={() => { uiSounds.click(); setMinutes(Math.ceil(focus.timeLeft / 60).toString()); setEditing(true); }}
              aria-label={`Tempo ${formatTime(focus.timeLeft)}. Editar minutos`}
              className={`text-3xl font-black tabular-nums tracking-tighter rounded-lg px-2 ${RING}`}
            >
              {formatTime(focus.timeLeft)}
            </button>
          )}
          <span className="text-[11px] uppercase font-bold tracking-[0.2em] text-cyan-400 mt-1">{focus.isRunning ? 'Focando' : 'Pausado'}</span>
        </div>
      </div>
      <div className="flex-1 flex flex-col justify-center items-center gap-4 min-w-[140px]">
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => sendFocusCommand('timer-adjust', -5)} aria-label="Menos 5 minutos" className={`w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-[11px] font-bold text-white/80 ${RING}`}>-5</button>
          <button
            onClick={() => sendFocusCommand('timer-toggle')}
            aria-label={focus.isRunning ? 'Pausar' : 'Iniciar'}
            className={`w-16 h-16 rounded-full flex items-center justify-center text-white ${RING} ${focus.isRunning ? 'bg-white/5 border border-white/10 hover:bg-white/10' : 'bg-gradient-to-br from-blue-600 to-cyan-600'}`}
          >
            <span className="material-symbols-outlined !text-[32px]" aria-hidden="true">{focus.isRunning ? 'pause' : 'play_arrow'}</span>
          </button>
          <button onClick={() => sendFocusCommand('timer-adjust', 5)} aria-label="Mais 5 minutos" className={`w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-[11px] font-bold text-white/80 ${RING}`}>+5</button>
        </div>
        <button onClick={() => sendFocusCommand('timer-stop')} className={`h-8 px-4 rounded-full text-white/70 hover:text-red-400 text-[11px] uppercase font-bold tracking-[0.2em] flex items-center gap-1.5 ${RING}`}>
          <span className="material-symbols-outlined !text-[12px]" aria-hidden="true">replay</span> Reiniciar
        </button>
      </div>
    </div>
  );
};
