import React, { useState, useEffect, useRef } from 'react';
import { GlassCard } from './GlassCard';
import { ThemeId } from '../types';

interface OnboardingOverlayProps {
  onComplete: (name: string, theme: ThemeId, startTour: boolean) => void;
  isDarkMode: boolean;
}

const THEMES: { id: ThemeId; label: string; preview: string }[] = [
  { id: 'fresh', label: 'Candy', preview: 'from-purple-300 to-emerald-300' },
  { id: 'liquid', label: 'Liquid', preview: 'from-indigo-700 to-pink-500' },
  { id: 'minimal', label: 'Glass', preview: 'from-zinc-200 to-zinc-600' },
  { id: 'nordic', label: 'Arctic', preview: 'from-emerald-500 to-cyan-700' },
  { id: 'waves', label: 'Ocean', preview: 'from-blue-600 to-cyan-400' }
];

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({ onComplete, isDarkMode }) => {
  const [name, setName] = useState('');
  const [theme, setTheme] = useState<ThemeId>('fresh');
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const finish = () => onComplete(name.trim() || 'Visitante', theme, true);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      finish();
      return;
    }
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const items = dialogRef.current.querySelectorAll<HTMLElement>('input, button');
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-[30px] p-4 overflow-y-auto"
    >
      <GlassCard isDarkMode={isDarkMode} className="w-full max-w-[480px] !p-8">
        <form onSubmit={(e) => { e.preventDefault(); finish(); }} className="flex flex-col gap-6 text-center text-white">
          <h2 id="onboarding-title" className="text-3xl font-bold">Boas-vindas</h2>

          <label className="flex flex-col gap-2 text-sm text-white/80">
            Como gostaria de ser chamado? (opcional)
            <input
              ref={inputRef}
              type="text"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              className="text-xl text-center text-white placeholder-white/70 bg-transparent border-b-2 border-white/60 py-2 outline-none rounded-t-lg focus-visible:border-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400"
            />
          </label>

          <fieldset>
            <legend className="text-sm text-white/80 mb-3 w-full">Escolha o visual</legend>
            <div className="flex justify-center gap-3">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={theme === t.id}
                  onClick={() => setTheme(t.id)}
                  className="flex flex-col items-center gap-1.5 rounded-2xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                >
                  <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${t.preview} ${theme === t.id ? 'ring-2 ring-white' : ''}`} />
                  <span className="text-[11px] text-white/80">{t.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <p className="text-xs leading-relaxed text-white/70">
            Seus dados ficam neste navegador, e as preferências de aparência podem ser sincronizadas pela sua conta do Chrome. Busca, clima, voz e IA só usam a internet depois que você usa esses recursos.
          </p>

          <button type="submit" className="h-11 rounded-full bg-white text-slate-900 font-semibold hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-400">
            Começar
          </button>
        </form>
      </GlassCard>
    </div>
  );
};
