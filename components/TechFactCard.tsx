import React, { useEffect, useState } from 'react';
import { storage, STORAGE_KEYS } from '../services/storageService';
import { getTechFact, hasApiKey } from '../services/geminiService';
import { TechFactData } from '../types';

interface TechFactCardProps {
  isDarkMode: boolean;
}

export const TechFactCard: React.FC<TechFactCardProps> = ({ isDarkMode }) => {
  const [data, setData] = useState<TechFactData | null>(null);
  const [loading, setLoading] = useState(true);
  const [canGenerate, setCanGenerate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFact = async () => {
      const today = new Date().toDateString();
      const cached = await storage.get<TechFactData>(STORAGE_KEYS.TECH_FACT_CACHE);
      const cachedDate = await storage.get<string>(STORAGE_KEYS.TECH_FACT_DATE);

      if (cached && cachedDate === today) setData(cached);
      setCanGenerate(await hasApiKey());
      setLoading(false);
    };
    loadFact();
  }, []);

  const handleGenerate = async () => {
    setBusy(true);
    setError('');
    const newData = await getTechFact();
    if (['Sem chave', 'Indisponível'].includes(newData.category)) {
      setError(newData.fact);
    } else {
      setData(newData);
      storage.set(STORAGE_KEYS.TECH_FACT_CACHE, newData);
      storage.set(STORAGE_KEYS.TECH_FACT_DATE, new Date().toDateString());
    }
    setBusy(false);
  };

  const textColor = isDarkMode ? "text-white/90" : "text-slate-700";
  const accentColor = isDarkMode ? "text-blue-300" : "text-blue-600";

  return (
    <div className="w-full h-full flex flex-col items-center justify-center animate-[fadeIn_0.5s] overflow-hidden">
      {loading ? (
        <div className={`animate-pulse flex flex-col items-center gap-2 w-full px-8`}>
             <div className={`h-3 w-16 rounded-full ${isDarkMode ? 'bg-white/10' : 'bg-black/5'}`}></div>
             <div className={`h-8 w-full rounded-lg ${isDarkMode ? 'bg-white/5' : 'bg-black/5'}`}></div>
        </div>
      ) : (
        <div className="w-full px-4 text-center flex flex-col items-center justify-center h-full gap-2">
           <div className="flex items-center gap-2 flex-shrink-0">
             <span className={`text-[11px] font-bold uppercase tracking-widest ${accentColor}`}>
               Curiosidade{data ? ` • ${data.category}` : ''}
             </span>
           </div>
           
          <div className="w-full overflow-hidden flex items-center justify-center">
              <p className={`text-xs font-light leading-relaxed text-center break-words whitespace-normal ${canGenerate ? 'line-clamp-3' : 'line-clamp-5'} ${textColor}`}>
                  {data ? data.fact : canGenerate ? 'Gere a curiosidade de hoje quando quiser.' : 'Adicione sua chave do Gemini nas configurações para ver a curiosidade.'}
              </p>
          </div>

          {error && <p role="status" className={`text-[11px] flex-shrink-0 ${textColor}`}>{error}</p>}
          {canGenerate && !data && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={busy}
              aria-label="Gerar com IA a curiosidade de hoje"
              className={`flex-shrink-0 min-h-[24px] px-2 rounded-md text-[11px] font-bold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 disabled:no-underline ${isDarkMode ? 'text-white/80 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {busy ? 'Gerando...' : 'Gerar com IA'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};