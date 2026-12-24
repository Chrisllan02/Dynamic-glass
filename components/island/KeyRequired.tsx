import React from 'react';
import { uiSounds } from '../../services/soundService';

export const KeyRequired: React.FC = () => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-4 px-10 text-center bg-black">
    <span className="material-symbols-outlined !text-[32px] text-white/70" aria-hidden="true">key</span>
    <p className="text-sm text-white/80">Para traduzir, adicione sua chave gratuita do Gemini em Ajustes, aba IA.</p>
    <button
      onClick={() => { uiSounds.click(); window.dispatchEvent(new CustomEvent('lumina-open-settings', { detail: { tab: 'ia' } })); }}
      className="px-4 h-9 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      Abrir Ajustes
    </button>
  </div>
);
