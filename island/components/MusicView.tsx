import React, { useEffect, useRef, useState } from 'react';
import type { MediaState } from '../lib/contract';
import { send } from '../lib/store';
import { useNow } from '../hooks/useNow';
import { ExternalIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from './icons';
import { IconButton, Private, ViewHeader, formatClock } from './parts';

export const hueOf = (text: string): number => {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash % 360;
};

const Disc: React.FC<{ media: MediaState }> = ({ media }) => {
  const [failed, setFailed] = useState<string | null>(null);
  const hue = hueOf(media.title);
  const source = media.artwork?.startsWith('data:image/') && failed !== media.artwork ? media.artwork : null;
  return (
    <div
      className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-white/10 ${media.isPlaying ? 'dg-spin' : ''}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 70) % 360} 70% 25%))` }}
    >
      {source && <img src={source} alt="" className="h-full w-full object-cover" onError={() => setFailed(source)} />}
      <span className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-black" />
    </div>
  );
};

const Seek: React.FC<{ position: number; duration: number }> = ({ position, duration }) => {
  const [drag, setDrag] = useState<number | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    let id: number | undefined;
    const commit = () => {
      void send({ type: 'media/command', action: 'seek', value: Number(input.value) });
      window.clearTimeout(id);
      id = window.setTimeout(() => setDrag(null), 600);
    };
    input.addEventListener('change', commit);
    return () => {
      input.removeEventListener('change', commit);
      window.clearTimeout(id);
    };
  }, []);
  const value = drag ?? position;
  return (
    <input
      ref={ref}
      type="range"
      min={0}
      max={Math.floor(duration)}
      step={1}
      value={Math.floor(value)}
      onChange={event => setDrag(Number(event.target.value))}
      onBlur={() => setDrag(null)}
      aria-label="Posição da faixa"
      aria-valuetext={`${formatClock(value)} de ${formatClock(duration)}`}
      className="h-8 w-full cursor-pointer accent-cyan-300"
    />
  );
};

export const MusicView: React.FC<{ media: MediaState | null; onBack: () => void }> = ({ media, onBack }) => {
  const now = useNow(Boolean(media?.isPlaying));
  if (!media) {
    return (
      <div className="w-[340px] max-w-full p-4">
        <ViewHeader title="Música" onBack={onBack} />
        <p className="px-2 pb-2 text-center text-white/70">Nada tocando agora. Dê play em qualquer aba e o controle aparece aqui.</p>
      </div>
    );
  }
  const duration = media.duration && Number.isFinite(media.duration) && media.duration > 0 ? media.duration : null;
  const elapsed = media.currentTime + (media.isPlaying ? Math.max(0, now - media.updatedAt) / 1000 : 0);
  const position = duration ? Math.min(elapsed, duration) : elapsed;
  const locked = media.canControl === false;
  return (
    <div className="w-[400px] max-w-full p-4">
      <ViewHeader title="Música" onBack={onBack}>
        <button type="button" onClick={() => void send({ type: 'media/open-tab' })} className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-semibold text-white/80 hover:bg-white/20 hover:text-white">
          <ExternalIcon size={14} />
          Ir para a aba
        </button>
      </ViewHeader>
      <div className="flex items-center gap-4">
        <Disc media={media} />
        <div className="min-w-0 flex-1">
          <div title={media.title}>
            <Private as="p" text={media.title} className="truncate text-[16px] font-bold" />
          </div>
          <Private as="p" text={media.artist} className="truncate text-[12px] text-cyan-300" />
          {!locked && duration && <Seek position={position} duration={duration} />}
          {!locked && (
            <div className="flex justify-between text-[11px] tabular-nums text-white/70">
              <Private text={formatClock(position)} />
              {duration && <Private text={formatClock(duration)} />}
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-center gap-3">
        {media.canSkip && (
          <IconButton label="Faixa anterior" onClick={() => void send({ type: 'media/command', action: 'prev' })}>
            <PrevIcon size={16} />
          </IconButton>
        )}
        {!locked && (
          <IconButton label={media.isPlaying ? 'Pausar' : 'Tocar'} onClick={() => void send({ type: 'media/command', action: 'toggle' })} className="!h-11 !w-11 !bg-white !text-black">
            {media.isPlaying ? <PauseIcon /> : <PlayIcon />}
          </IconButton>
        )}
        {media.canSkip && (
          <IconButton label="Próxima faixa" onClick={() => void send({ type: 'media/command', action: 'next' })}>
            <NextIcon size={16} />
          </IconButton>
        )}
      </div>
      {locked && <p className="mt-2 px-2 text-center text-[12px] text-white/70">Este site não deixa controlar daqui. Use o botão Ir para a aba.</p>}
    </div>
  );
};
