import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GlassCard } from './GlassCard';

interface GuidedTourProps {
  onComplete: () => void;
  isDarkMode: boolean;
}

interface TourStep {
  targetId: string;
  title: string;
  content: string;
}

const STEPS: TourStep[] = [
  { targetId: 'dynamic-island-pill', title: 'Central de Comando', content: 'A ilha abre o timer, a agenda e outras ferramentas.' },
  { targetId: 'intro-widgets-area', title: 'Widgets', content: 'Clima e planejador ficam à mão. Clique para expandir.' },
  { targetId: 'header-apps-btn', title: 'Atalhos', content: 'Abra Gmail, Drive, Agenda e outros sites sem procurar.' },
  { targetId: 'header-settings-btn', title: 'Ajustes', content: 'Personalize temas e sons aqui.' }
];

export const GuidedTour: React.FC<GuidedTourProps> = ({ onComplete }) => {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const handleNext = useCallback(() => {
    if (index < STEPS.length - 1) setIndex(index + 1);
    else onComplete();
  }, [index, onComplete]);

  const updateRect = useCallback(() => {
    const el = document.getElementById(STEPS[index].targetId);
    if (!el) {
      handleNext();
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ x: r.left - 12, y: r.top - 12, w: r.width + 24, h: r.height + 24 });
  }, [index, handleNext]);

  useEffect(() => {
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [updateRect]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button'));
      const current = items.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      items[(current + (e.shiftKey ? items.length - 1 : 1)) % items.length]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onComplete]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      const target = opener && opener !== document.body && opener.isConnected ? opener : document.querySelector<HTMLElement>('#header-settings-btn button');
      target?.focus();
    };
  }, []);

  const ready = !!rect;
  useEffect(() => { if (ready) nextRef.current?.focus(); }, [ready, index]);

  if (!rect) return null;
  const step = STEPS[index];
  const left = Math.max(20, Math.min(rect.x, window.innerWidth - 360));
  const below = rect.y + rect.h + 16;
  const top = Math.max(20, Math.min(below, window.innerHeight - 260));

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="tour-title" className="fixed inset-0 z-[10000] pointer-events-auto">
      <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <defs>
          <mask id="tour-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx="20" fill="black" />
          </mask>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="rgba(0, 0, 0, 0.7)" mask="url(#tour-mask)" />
      </svg>

      <div className="absolute motion-safe:transition-all motion-safe:duration-500" style={{ left, top }}>
        <GlassCard isDarkMode={true} className="w-[340px] !p-6 bg-[#121212]/95 border border-white/20 shadow-2xl">
          <p className="text-[11px] text-white/70 mb-2">Passo {index + 1} de {STEPS.length}</p>
          <h3 id="tour-title" className="text-xl font-bold text-white mb-2">{step.title}</h3>
          <p className="text-sm text-white/80 leading-relaxed mb-6" aria-live="polite">{step.content}</p>
          <div className="flex justify-between items-center border-t border-white/10 pt-4">
            <button type="button" onClick={onComplete} className="h-9 px-3 rounded-full text-xs font-medium text-white/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Pular</button>
            <button ref={nextRef} type="button" onClick={handleNext} className="h-9 px-5 rounded-full text-sm font-semibold bg-white text-slate-900 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400">
              {index === STEPS.length - 1 ? 'Concluir' : 'Próximo'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
