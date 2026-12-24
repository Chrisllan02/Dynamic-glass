import React, { useState, useEffect, useRef } from 'react';
import { IslandConfig, IslandState, IslandAppId } from '../types';
import { uiSounds } from '../services/soundService';
import { CalculatorScreen } from './island/CalculatorScreen';
import { CalendarScreen } from './island/CalendarScreen';
import { CameraScreen } from './island/CameraScreen';
import { TranslateScreen } from './island/TranslateScreen';
import { FocusScreen, FocusData, formatTime, sendFocusCommand } from './island/FocusScreen';
import { AskAiScreen, useAskAi } from './island/AskAiScreen';
import { KeyRequired } from './island/KeyRequired';
import { useGeminiKey } from './island/useGeminiKey';

interface DynamicIslandProps {
    islandConfig?: IslandConfig;
    isDarkMode?: boolean;
    isHidden?: boolean;
}

const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';
const PERSISTENT: IslandState[] = ['camera', 'calculator', 'translate', 'ask-ai'];
const SAT_RADIUS = 18;
const SAT_LENGTH = 2 * Math.PI * SAT_RADIUS;

const APPS: { id: IslandAppId | 'ask-ai'; icon: string; label: string }[] = [
    { id: 'translate', icon: 'translate', label: 'Tradutor' },
    { id: 'calendar', icon: 'event', label: 'Agenda' },
    { id: 'ask-ai', icon: 'auto_awesome', label: 'IA' },
    { id: 'focus-timer', icon: 'timer', label: 'Foco' },
    { id: 'camera', icon: 'videocam', label: 'Espelho' },
    { id: 'calculator', icon: 'calculate', label: 'Calculadora' }
];

const DIMENSIONS: Record<IslandState, { w: number; h: number; r: number }> = {
    'idle': { w: 130, h: 40, r: 20 },
    'menu': { w: 480, h: 90, r: 45 },
    'translate': { w: 500, h: 360, r: 44 },
    'focus-timer': { w: 380, h: 200, r: 48 },
    'ask-ai': { w: 480, h: 360, r: 44 },
    'camera': { w: 400, h: 320, r: 32 },
    'calendar': { w: 480, h: 300, r: 40 },
    'calculator': { w: 300, h: 440, r: 40 }
};

const BACKLIGHT: Partial<Record<IslandState, string>> = {
    'focus-timer': '#3b82f6',
    'ask-ai': '#a855f7',
    'translate': '#60a5fa',
    'calculator': '#f97316'
};

export const DynamicIsland: React.FC<DynamicIslandProps> = ({ isDarkMode = true, isHidden = false, islandConfig }) => {
    const [state, setState] = useState<IslandState>('idle');
    const [contentVisible, setContentVisible] = useState(true);
    const [focus, setFocus] = useState<FocusData>({ timeLeft: 25 * 60, isRunning: false, totalTime: 25 * 60 });
    const hasKey = useGeminiKey();
    const chat = useAskAi();
    const pillRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout>>();
    const swapTimerRef = useRef<ReturnType<typeof setTimeout>>();
    const searchTimerRef = useRef<ReturnType<typeof setTimeout>>();
    const refocusRef = useRef(false);
    const hoverTimerRef = useRef<ReturnType<typeof setTimeout>>();
    const hoverOpenedAtRef = useRef(0);
    const stateRef = useRef<IslandState>(state);
    stateRef.current = state;

    const hasKeyboardFocus = () => {
        const active = document.activeElement;
        return !!active && !!pillRef.current?.contains(active) && active.matches(':focus-visible');
    };

    const goTo = (next: IslandState) => {
        clearTimeout(closeTimerRef.current);
        clearTimeout(hoverTimerRef.current);
        hoverOpenedAtRef.current = 0;
        stateRef.current = next;
        clearTimeout(swapTimerRef.current);
        refocusRef.current = hasKeyboardFocus();
        if ((state === 'idle' && next === 'menu') || (state === 'menu' && next === 'idle')) {
            setState(next);
            setContentVisible(true);
            return;
        }
        setContentVisible(false);
        swapTimerRef.current = setTimeout(() => {
            setState(next);
            setContentVisible(true);
        }, 150);
    };

    const goToRef = useRef(goTo);
    goToRef.current = goTo;
    const sendRef = useRef(chat.send);
    sendRef.current = chat.send;

    useEffect(() => {
        if (!refocusRef.current) return;
        refocusRef.current = false;
        const pill = pillRef.current;
        if (pill && !pill.contains(document.activeElement)) pill.querySelector<HTMLElement>('button, input')?.focus();
    }, [state]);

    useEffect(() => {
        const onFocusUpdate = (e: Event) => {
            const { timeLeft, isRunning, totalTime } = (e as CustomEvent).detail.payload;
            setFocus({ timeLeft, isRunning, totalTime: totalTime || Math.max(timeLeft, 25 * 60) });
        };
        const onAiSearch = (e: Event) => {
            const query: string | undefined = (e as CustomEvent).detail?.query;
            goToRef.current('ask-ai');
            if (!query) return;
            clearTimeout(searchTimerRef.current);
            searchTimerRef.current = setTimeout(() => sendRef.current(query), 500);
        };
        window.addEventListener('lumina-update', onFocusUpdate);
        window.addEventListener('lumina-ai-search', onAiSearch);
        window.addEventListener('lumina-open-settings', closeForSettings);
        return () => {
            window.removeEventListener('lumina-update', onFocusUpdate);
            window.removeEventListener('lumina-ai-search', onAiSearch);
            window.removeEventListener('lumina-open-settings', closeForSettings);
            clearTimeout(closeTimerRef.current);
            clearTimeout(swapTimerRef.current);
            clearTimeout(searchTimerRef.current);
            clearTimeout(hoverTimerRef.current);
        };
        function closeForSettings() { goToRef.current('idle'); }
    }, []);

    useEffect(() => {
        if (state === 'idle') return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') goToRef.current('idle');
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [state]);

    useEffect(() => {
        if (isHidden) goToRef.current('idle');
    }, [isHidden]);

    const handleMouseEnter = () => {
        clearTimeout(closeTimerRef.current);
        if (state === 'idle') {
            clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = setTimeout(() => {
                if (stateRef.current !== 'idle') return;
                uiSounds.hover();
                goToRef.current('menu');
                hoverOpenedAtRef.current = Date.now();
            }, 180);
        }
    };

    const handleMouseLeave = () => {
        clearTimeout(hoverTimerRef.current);
        if (state === 'idle' || PERSISTENT.includes(state)) return;
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
            if (!hasKeyboardFocus() && !PERSISTENT.includes(stateRef.current)) goToRef.current('idle');
        }, 450);
    };

    const apps = APPS.filter(app => app.id === 'ask-ai' ? hasKey : islandConfig?.enabledApps?.includes(app.id) ?? true);
    const dims = state === 'idle' && focus.isRunning ? { w: 240, h: 48, r: 24 }
        : state === 'menu' ? { ...DIMENSIONS.menu, w: Math.max(200, apps.length * 74 + 40) }
        : DIMENSIONS[state];
    const showFocusSphere = focus.isRunning && state !== 'focus-timer';
    const satOffset = SAT_LENGTH - (focus.timeLeft / (focus.totalTime || 1)) * SAT_LENGTH;
    const isTool = state !== 'idle' && state !== 'menu';
    const cornerButton = `absolute top-3 z-50 w-8 h-8 rounded-full bg-black/60 hover:bg-white/20 text-white/80 flex items-center justify-center ${RING}`;

    const renderScreen = () => {
        switch (state) {
            case 'calculator': return <CalculatorScreen />;
            case 'calendar': return <CalendarScreen />;
            case 'camera': return <CameraScreen />;
            case 'focus-timer': return <FocusScreen focus={focus} />;
            case 'translate': return hasKey ? <TranslateScreen /> : <KeyRequired />;
            case 'ask-ai': return hasKey ? <AskAiScreen chat={chat} /> : <KeyRequired />;
            default: return null;
        }
    };

    return (
        <div id="dynamic-island-container" className={`fixed top-4 left-1/2 z-[2147483647] transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] motion-reduce:transition-none ${isHidden ? 'invisible opacity-0 -translate-y-24' : 'opacity-100'}`}>
            <div
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-5 rounded-[60px] transition-all duration-500 motion-reduce:transition-none pointer-events-none z-0"
                style={{
                    width: `${dims.w + 40}px`,
                    height: `${dims.h + 40}px`,
                    maxWidth: 'calc(100vw - 16px)',
                    backgroundColor: focus.isRunning ? '#3b82f6' : BACKLIGHT[state] ?? '#ffffff',
                    opacity: state === 'idle' && !focus.isRunning ? 0.15 : 0.4,
                    filter: 'blur(40px)'
                }}
            />

            <div
                ref={pillRef}
                id="dynamic-island-pill"
                className={`relative z-20 bg-black text-white ${isDarkMode ? 'shadow-[0_40px_80px_-15px_rgba(0,0,0,0.9)]' : 'shadow-[0_40px_80px_-15px_rgba(0,0,0,0.8)]'} ring-1 ring-white/10 transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] motion-reduce:transition-none overflow-hidden -translate-x-1/2`}
                style={{ width: `${dims.w}px`, maxWidth: 'calc(100vw - 16px)', height: `${dims.h}px`, borderRadius: `${dims.r}px` }}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                <div className={`w-full h-full relative transition-all duration-300 motion-reduce:transition-none ${contentVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
                    {state === 'idle' && (
                        <button
                            onClick={() => goTo('menu')}
                            aria-label="Abrir ilha"
                            className="w-full h-full flex items-center justify-center gap-3 rounded-[inherit] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400"
                        >
                            {focus.isRunning && <span className="text-[11px] font-mono text-blue-400 font-bold tracking-wider">{formatTime(focus.timeLeft)}</span>}
                        </button>
                    )}

                    {state === 'menu' && (
                        <div className="w-full h-full flex items-center [justify-content:safe_space-evenly] gap-1 px-4 overflow-x-auto">
                            {apps.map(app => (
                                <button key={app.id} onClick={(e) => { if (e.detail > 0 && Date.now() - hoverOpenedAtRef.current < 350) return; uiSounds.click(); goTo(app.id); }} className={`shrink-0 flex flex-col items-center gap-1 group rounded-2xl ${RING}`}>
                                    <span className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-white/20 transition-all motion-reduce:transition-none">
                                        <span className="material-symbols-outlined !text-[24px]" aria-hidden="true">{app.icon}</span>
                                    </span>
                                    <span className="text-[11px] font-bold text-white/70 group-hover:text-white">{app.label}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {isTool && (
                        <>
                            <button onClick={() => { uiSounds.click(); goTo('menu'); }} aria-label="Voltar ao menu" className={`${cornerButton} left-3`}>
                                <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">arrow_back</span>
                            </button>
                            <button onClick={() => { uiSounds.click(); goTo('idle'); }} aria-label="Fechar" className={`${cornerButton} right-3`}>
                                <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">close</span>
                            </button>
                            <div className="w-full h-full overflow-auto">{renderScreen()}</div>
                        </>
                    )}
                </div>
            </div>

            {showFocusSphere && (
                <div className="absolute top-0 left-0 w-12 h-12 z-0" style={{ marginLeft: `${-(dims.w / 2) - 56}px` }}>
                    <button
                        onClick={() => goTo('focus-timer')}
                        aria-label={`Abrir foco, faltam ${Math.ceil(focus.timeLeft / 60)} minutos`}
                        className={`w-full h-full rounded-full bg-black border border-white/10 relative flex items-center justify-center text-white ${RING}`}
                    >
                        <svg className="absolute inset-0 w-full h-full -rotate-90 p-1" viewBox="0 0 48 48" aria-hidden="true">
                            <circle cx="24" cy="24" r={SAT_RADIUS} stroke="rgba(255,255,255,0.1)" strokeWidth="3" fill="transparent" />
                            <circle cx="24" cy="24" r={SAT_RADIUS} stroke="#3b82f6" strokeWidth="3" fill="transparent" strokeDasharray={SAT_LENGTH} strokeDashoffset={satOffset} strokeLinecap="round" />
                        </svg>
                        <span className="text-[11px] font-bold tabular-nums">{Math.ceil(focus.timeLeft / 60)}m</span>
                    </button>
                    <button
                        onClick={() => { uiSounds.click(); sendFocusCommand('timer-toggle'); }}
                        aria-label="Pausar foco"
                        className={`absolute top-14 left-2 w-8 h-8 rounded-full bg-black border border-white/10 text-white flex items-center justify-center ${RING}`}
                    >
                        <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">pause</span>
                    </button>
                </div>
            )}
        </div>
    );
};
