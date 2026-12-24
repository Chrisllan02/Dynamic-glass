import React, { useEffect, useRef, useState } from 'react';
import { useIslandTools } from '../../hooks/useIslandTools';
import { uiSounds } from '../../services/soundService';

const RING = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';

export const TranslateScreen: React.FC = () => {
  const { translateData, setTranslateData, handleTranslate, toggleListening, swapLanguages, setLanguage, speakText, LANGUAGES } = useIslandTools();
  const [copied, setCopied] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const paste = async () => {
    textRef.current?.focus();
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      uiSounds.click();
      handleTranslate(text);
    } catch {
      uiSounds.error();
      setTranslateData(d => ({ ...d, output: 'Não foi possível ler a área de transferência. Use Ctrl+V.' }));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(translateData.output);
      uiSounds.success();
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      uiSounds.error();
    }
  };

  const select = (type: 'source' | 'target') => (
    <select
      aria-label={type === 'source' ? 'Idioma de origem' : 'Idioma de destino'}
      value={type === 'source' ? translateData.sourceLang : translateData.targetLang}
      onChange={e => setLanguage(type, e.target.value)}
      className={`h-8 bg-black border border-white/20 text-white text-[11px] font-bold rounded-full px-3 cursor-pointer ${RING}`}
    >
      {LANGUAGES.map(l => <option key={l.code} value={l.code} className="bg-black text-white">{l.label}</option>)}
    </select>
  );

  return (
    <div className="w-full h-full flex flex-col bg-black">
      <div className="flex-1 min-h-0 bg-gradient-to-b from-white/10 to-transparent px-6 pt-3 pb-3 flex flex-col gap-2 border-b border-white/10">
        <div className="pl-8">{select('source')}</div>
        <textarea
          ref={textRef}
          aria-label="Texto para traduzir"
          value={translateData.input}
          onChange={e => setTranslateData(d => ({ ...d, input: e.target.value }))}
          placeholder={translateData.isListening ? 'Ouvindo...' : 'Digite ou cole o texto...'}
          className={`flex-1 min-h-0 w-full bg-transparent rounded-lg text-xl font-light text-white resize-none placeholder-white/70 text-center ${RING}`}
        />
        <div className="flex justify-end items-center gap-2">
          <button onClick={toggleListening} aria-label={translateData.isListening ? 'Parar de ouvir' : 'Falar o texto'} className={`w-9 h-9 rounded-full flex items-center justify-center text-white ${RING} ${translateData.isListening ? 'bg-red-600' : 'bg-white/10 hover:bg-white/20'}`}>
            <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">{translateData.isListening ? 'mic_off' : 'mic'}</span>
          </button>
          <button onClick={swapLanguages} aria-label="Inverter idiomas" className={`w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white ${RING}`}>
            <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">swap_vert</span>
          </button>
          {translateData.input ? (
            <>
              <button onClick={() => { uiSounds.click(); setTranslateData(d => ({ ...d, input: '', output: '' })); }} aria-label="Limpar" className={`w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80 ${RING}`}>
                <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">backspace</span>
              </button>
              <button onClick={() => { uiSounds.click(); handleTranslate(); }} className={`h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] uppercase tracking-wider ${RING}`}>Traduzir</button>
            </>
          ) : (
            <button onClick={paste} aria-label="Colar e traduzir" className={`w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white ${RING}`}>
              <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">content_paste</span>
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 min-h-0 px-6 py-3 flex flex-col gap-2">
        <div className="flex-1 min-h-0 overflow-y-auto glass-scroll text-center" aria-live="polite">
          <p className="text-lg font-medium text-blue-300">{translateData.loading ? 'Traduzindo...' : translateData.output || 'Tradução...'}</p>
        </div>
        <div className="flex justify-between items-center">
          {select('target')}
          {translateData.output && (
            <div className="flex gap-2">
              <button onClick={copy} aria-label="Copiar tradução" className={`w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:bg-white/10 ${RING}`}>
                <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">{copied ? 'check' : 'content_copy'}</span>
              </button>
              <button onClick={() => speakText(translateData.output, translateData.targetLang)} aria-label="Ouvir tradução" className={`w-9 h-9 rounded-full flex items-center justify-center ${RING} ${translateData.isSpeaking ? 'bg-blue-600 text-white' : 'text-white/80 hover:bg-white/10'}`}>
                <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">volume_up</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
