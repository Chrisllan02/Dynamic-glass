import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ActivityId, TimerStatus } from '../lib/contract';
import { nextItem, remainingMs, send } from '../lib/store';
import { chime } from '../lib/chime';
import { useIsland } from '../hooks/useIsland';
import { useNow } from '../hooks/useNow';
import { AgendaView } from './AgendaView';
import { FocusView } from './FocusView';
import { MusicView, hueOf } from './MusicView';
import { CalendarIcon, CloseIcon, EyeOffIcon, MusicIcon, TimerIcon } from './icons';
import { Bars, Private, formatClock } from './parts';

type View = 'idle' | 'menu' | 'hiding' | ActivityId;

const ACTIVITIES: { id: ActivityId; label: string; Icon: typeof MusicIcon }[] = [
  { id: 'music', label: 'Música', Icon: MusicIcon },
  { id: 'focus', label: 'Foco', Icon: TimerIcon },
  { id: 'agenda', label: 'Agenda', Icon: CalendarIcon },
];

export const Island: React.FC<{ host: string }> = ({ host }) => {
  const { ready, settings, timer, agenda, media } = useIsland();
  const [view, setView] = useState<View>('idle');
  const [size, setSize] = useState({ width: 112, height: 30 });
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<number>();
  const keyboardRef = useRef(false);
  const hoverOpenedRef = useRef(0);
  const lastStatusRef = useRef<TimerStatus | null>(null);

  const { activities, position } = settings;
  const visible = ready && settings.enabled && !settings.hiddenSites.includes(host);
  const liveMedia = activities.music && media?.isPlaying ? media : null;
  const agendaCount = Object.values(agenda).reduce((sum, list) => sum + list.length, 0);
  const now = useNow(visible && (timer.status === 'running' || (activities.agenda && agendaCount > 0)));
  const left = remainingMs(timer, now);
  const status: TimerStatus = timer.status === 'running' && left <= 0 ? 'finished' : timer.status;
  const upcoming = activities.agenda ? nextItem(agenda, new Date(now)) : null;
  const soon = upcoming && upcoming.startsInMs >= -60000 && upcoming.startsInMs <= 3600000 ? upcoming : null;
  const showTimer = activities.focus && (status === 'running' || status === 'paused');
  const finished = activities.focus && status === 'finished';
  const live = Boolean(liveMedia || showTimer || finished || soon);

  const clearHover = useCallback(() => window.clearTimeout(hoverRef.current), []);

  const focusInside = () => {
    const root = rootRef.current;
    const scope = root?.getRootNode() as Document | ShadowRoot | undefined;
    const active = scope?.activeElement;
    return root && active && root.contains(active) ? active : null;
  };

  const go = useCallback((next: View) => {
    window.clearTimeout(hoverRef.current);
    setView(next);
  }, []);

  const close = useCallback((restoreFocus: boolean) => {
    keyboardRef.current = restoreFocus;
    go('idle');
  }, [go]);

  useEffect(() => clearHover, [clearHover]);

  useEffect(() => {
    if (!ready) return;
    const previous = lastStatusRef.current;
    lastStatusRef.current = status;
    if (previous === 'running' && status === 'finished' && visible && settings.sounds && activities.focus && document.visibilityState === 'visible') chime();
  }, [ready, status, visible, settings.sounds, activities.focus]);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    const measure = () => setSize({ width: node.offsetWidth, height: node.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [view, visible]);

  useEffect(() => {
    if (!keyboardRef.current) return;
    rootRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [view]);

  useEffect(() => {
    if (view === 'idle' || view === 'hiding') return;
    const onPointer = (event: Event) => {
      const root = rootRef.current;
      if (!root) return;
      const scope = root.getRootNode();
      const boundary: EventTarget = scope instanceof ShadowRoot ? scope.host : root;
      if (!event.composedPath().includes(boundary)) close(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(false);
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [view, close]);

  useEffect(() => {
    if (view !== 'hiding') return;
    const id = window.setTimeout(() => {
      void send({ type: 'site/hide', host });
      setView('idle');
    }, 2500);
    return () => window.clearTimeout(id);
  }, [view, host]);

  const announcement = <div aria-live="polite" className="sr-only">{visible && finished ? 'Tempo de foco encerrado.' : ''}</div>;

  if (!visible) return null;

  const onEnter = (event: React.PointerEvent) => {
    clearHover();
    if (event.pointerType === 'touch' || view !== 'idle') return;
    hoverRef.current = window.setTimeout(() => {
      keyboardRef.current = false;
      hoverOpenedRef.current = Date.now();
      setView('menu');
    }, 180);
  };

  const onLeave = (event: React.PointerEvent) => {
    clearHover();
    if (event.pointerType === 'touch' || view === 'idle' || view === 'hiding') return;
    hoverRef.current = window.setTimeout(() => {
      const active = focusInside();
      if (active && (active.tagName === 'IFRAME' || active.matches(':focus-visible'))) return;
      close(false);
    }, 500);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    event.stopPropagation();
    keyboardRef.current = true;
    if (event.key === 'Escape' && view !== 'idle') {
      event.preventDefault();
      close(true);
    }
  };

  const open = (next: View) => () => {
    keyboardRef.current = true;
    hoverOpenedRef.current = 0;
    go(next);
  };

  const pick = (next: View) => (event: React.MouseEvent) => {
    if (event.detail > 0 && Date.now() - hoverOpenedRef.current < 350) return;
    open(next)();
  };

  const back = () => {
    keyboardRef.current = true;
    go('menu');
  };

  const hue = view === 'focus' || showTimer || finished ? 200 : liveMedia ? hueOf(liveMedia.title) : view === 'music' && media ? hueOf(media.title) : null;
  const place: React.CSSProperties = position === 'left' ? { left: 16 } : position === 'right' ? { right: 16 } : { left: '50%', transform: 'translateX(-50%)' };
  const summary = [liveMedia?.title, showTimer ? `tempo restante ${formatClock(Math.ceil(left / 1000))}` : null, finished ? 'tempo de foco encerrado' : null, soon?.item.title].filter(Boolean).join(', ');

  return (
    <div
      ref={rootRef}
      className="dg-root pointer-events-none fixed top-[8px] z-[2147483647]"
      data-idle={view === 'idle' ? true : undefined}
      onClick={event => {
        if (view === 'idle' && event.target === event.currentTarget) open('menu')();
      }}
      style={{ ...place, maxWidth: 'calc(100vw - 16px)' }}
      onKeyDown={onKeyDown}
      onKeyUp={event => event.stopPropagation()}
      onKeyPress={event => event.stopPropagation()}
    >
      {announcement}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[60px]"
        style={{ background: hue === null ? '#fff' : `hsl(${hue} 90% 60%)`, filter: 'blur(32px)', opacity: view === 'idle' && !live ? 0.14 : 0.38 }}
      />
      <div
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        className="dg-morph pointer-events-auto relative overflow-hidden bg-black shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)] ring-1 ring-white/10"
        style={{ width: size.width, height: size.height, maxWidth: 'calc(100vw - 16px)', maxHeight: 'calc(100vh - 16px)', borderRadius: view === 'idle' ? size.height / 2 : 32 }}
      >
        <div className="dg-scroll flex justify-center overflow-y-auto overflow-x-hidden" style={{ maxHeight: 'calc(100vh - 16px)' }}>
          <div key={view} ref={contentRef} className="dg-fade h-max w-max shrink-0" style={{ maxWidth: 'calc(100vw - 16px)' }}>
            {view === 'idle' && (
              <div className={`flex items-center ${live ? 'h-[38px] max-w-[260px]' : 'h-[30px]'}`}>
                <button
                  type="button"
                  data-autofocus
                  aria-expanded={false}
                  aria-label={summary ? `Abrir ilha: ${summary}` : 'Abrir ilha'}
                  onClick={open('menu')}
                  className={`dg-touch flex h-full min-w-[112px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-full ${live ? 'px-4' : ''} !outline-offset-[-3px]`}
                >
                  {!live && <span className="h-1.5 w-1.5 rounded-full bg-white/40" />}
                  {liveMedia && (
                    <>
                      <Bars />
                      <Private text={liveMedia.title} className="min-w-0 truncate text-[12px] font-semibold text-white/80" />
                    </>
                  )}
                  {showTimer && <Private text={formatClock(Math.ceil(left / 1000))} className={`shrink-0 text-[12px] font-bold tabular-nums ${status === 'running' ? 'text-cyan-300' : 'text-white/70'}`} />}
                  {finished && <Private text="Tempo! Pausa merecida" className="truncate text-[12px] font-semibold text-cyan-300" />}
                  {!liveMedia && !showTimer && !finished && soon && (
                    <Private text={`${soon.item.title} ${soon.startsInMs < 60000 ? 'agora' : `em ${Math.ceil(soon.startsInMs / 60000)} min`}`} className="truncate text-[12px] font-semibold text-white/80" />
                  )}
                </button>
                {finished && (
                  <button type="button" aria-label="Dispensar aviso do tempo" onClick={() => void send({ type: 'timer/reset' })} className="dg-touch mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>
            )}
            {view === 'menu' && (
              <div className="flex items-center gap-3 px-5 py-3">
                {ACTIVITIES.filter(activity => activities[activity.id]).map(({ id, label, Icon }, index) => (
                  <button key={id} type="button" data-autofocus={index === 0 ? true : undefined} onClick={pick(id)} className="group flex w-14 flex-col items-center gap-1.5 rounded-2xl">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 transition-transform group-hover:scale-110 group-hover:bg-white/20">
                      <Icon size={20} />
                    </span>
                    <span className="text-[11px] font-semibold text-white/80">{label}</span>
                  </button>
                ))}
                <button type="button" aria-label="Ocultar neste site" title="Ocultar neste site" onClick={pick('hiding')} className="dg-touch flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white">
                  <EyeOffIcon size={16} />
                </button>
              </div>
            )}
            {view === 'hiding' && (
              <div role="status" className="flex w-[340px] max-w-full items-center gap-3 px-5 py-3">
                <p className="flex-1 text-[12px] text-white/80">Ilha oculta neste site. Para voltar, clique no ícone da extensão.</p>
                <button type="button" data-autofocus onClick={open('menu')} className="h-8 rounded-full bg-white px-3 text-[12px] font-semibold text-black">Desfazer</button>
              </div>
            )}
            {view === 'music' && <MusicView media={media} onBack={back} />}
            {view === 'focus' && <FocusView timer={timer} status={status} left={left} onBack={back} />}
            {view === 'agenda' && <AgendaView agenda={agenda} onBack={back} />}
          </div>
        </div>
      </div>
    </div>
  );
};
