
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { uiSounds } from '../services/soundService';
import { storage, STORAGE_KEYS } from '../services/storageService';

declare var chrome: any;

type Suggestion = { text: string; type: 'link' | 'bookmark'; url: string };

const toWebUrl = (raw: string): string | null => {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
};

interface SearchBarProps {
  isDarkMode?: boolean;
  links?: { name: string; url: string }[];
}

export const SearchBar: React.FC<SearchBarProps> = ({ isDarkMode = true, links = [] }) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [hasBookmarks, setHasBookmarks] = useState(false);
  const [hasKey, setHasKey] = useState(false);
  const [notice, setNotice] = useState('');
  const recognitionRef = useRef<any>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>();
  const [dismissed, setDismissed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isListening, setIsListening] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const canAskBookmarks = typeof chrome !== 'undefined' && !!chrome.permissions;
  const showSuggestions = isFocused && !dismissed && !!query.trim() && (suggestions.length > 0 || (!hasBookmarks && canAskBookmarks));
  const listOpen = showSuggestions && suggestions.length > 0;
  const activeIndex = listOpen && selectedIndex < suggestions.length ? selectedIndex : -1;

  useEffect(() => {
    let alive = true;
    const readKey = () => {
      storage.get<string>(STORAGE_KEYS.USER_API_KEY).then(k => { if (alive) setHasKey(!!k); });
    };
    readKey();
    window.addEventListener('lumina-apikey-changed', readKey);
    const permissions = typeof chrome !== 'undefined' ? chrome.permissions : undefined;
    const readBookmarks = () => {
      permissions?.contains({ permissions: ['bookmarks'] }, (ok: boolean) => { if (alive) setHasBookmarks(!!ok); });
    };
    readBookmarks();
    permissions?.onAdded?.addListener(readBookmarks);
    permissions?.onRemoved?.addListener(readBookmarks);
    return () => {
      alive = false;
      window.removeEventListener('lumina-apikey-changed', readKey);
      permissions?.onAdded?.removeListener(readBookmarks);
      permissions?.onRemoved?.removeListener(readBookmarks);
      recognitionRef.current?.abort();
      clearTimeout(blurTimer.current);
    };
  }, []);

  useEffect(() => {
    const term = query.trim().toLowerCase();
    setSelectedIndex(-1);
    if (!term) {
      setSuggestions([]);
      return;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      const results: Suggestion[] = [];
      links
        .filter(l => toWebUrl(l.url) && `${l.name} ${l.url}`.toLowerCase().includes(term))
        .slice(0, 4)
        .forEach(l => results.push({ text: l.name, type: 'link', url: l.url }));
      if (hasBookmarks && typeof chrome !== 'undefined' && chrome.bookmarks) {
        const found = await new Promise<any[]>(resolve => chrome.bookmarks.search(term, (r: any[]) => resolve(r || [])));
        found
          .filter(b => b.url && toWebUrl(b.url))
          .slice(0, 4)
          .forEach(b => results.push({ text: b.title || b.url, type: 'bookmark', url: b.url }));
      }
      if (alive) setSuggestions(results);
    }, 150);
    return () => { alive = false; clearTimeout(timer); };
  }, [query, hasBookmarks, links]);

  const enableBookmarks = () => {
    chrome.permissions.request({ permissions: ['bookmarks'] }, (granted: boolean) => setHasBookmarks(!!granted));
  };

  const handleSearch = useCallback((e?: React.FormEvent, overrideQuery?: string, overrideUrl?: string) => {
    if (e) e.preventDefault();
    setNotice('');
    if (overrideUrl) {
      const safe = toWebUrl(overrideUrl);
      if (safe) window.location.href = safe;
      return;
    }
    const text = (overrideQuery || query).trim();
    if (!text) return;
    if (/^https?:\/\/\S+$/i.test(text)) {
      const safe = toWebUrl(text);
      if (safe) window.location.href = safe;
      return;
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text) || /^(javascript|data|file|chrome|about|vbscript|blob):\S/i.test(text)) {
      setNotice('Só é possível abrir endereços http ou https.');
      return;
    }
    if (/^[^\s\/?#@]+\.[a-z]{2,}(?::\d+)?(?:[\/?#]\S*)?$/i.test(text)) {
      const safe = toWebUrl(`https://${text}`);
      if (safe) window.location.href = safe;
      return;
    }
    if (typeof chrome !== 'undefined' && chrome.search) {
      chrome.search.query({ text, disposition: 'CURRENT_TAB' });
    } else {
      setNotice('A busca só funciona com a extensão instalada.');
    }
  }, [query]);

  const toggleVoiceSearch = () => {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
          recognitionRef.current?.abort();
          const recognition = new SpeechRecognition();
          recognitionRef.current = recognition;
          recognition.lang = 'pt-BR';
          recognition.onstart = () => setIsListening(true);
          recognition.onend = () => setIsListening(false);
          recognition.onresult = (event: any) => {
              setQuery(event.results[0][0].transcript);
              setDismissed(false);
              setIsFocused(true);
          };
          recognition.start();
      }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
          e.preventDefault();
          setDismissed(false);
          setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
      } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex(prev => Math.max(prev - 1, -1));
      } else if (e.key === 'Escape') {
          e.preventDefault();
          if (showSuggestions) setDismissed(true);
          else setQuery('');
          setSelectedIndex(-1);
      } else if (e.key === 'Enter' && activeIndex >= 0) {
          e.preventDefault();
          const selected = suggestions[activeIndex];
          setQuery(selected.text);
          handleSearch(undefined, selected.text, selected.url);
      }
  };

  const handleAiSearch = (e: React.MouseEvent) => {
      e.preventDefault();
      uiSounds.click();
      window.dispatchEvent(new CustomEvent('lumina-ai-search', { 
          detail: { query: query } 
      }));
  };

  return (
    <div className="relative w-full max-w-[600px] mx-auto z-50" ref={containerRef} onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented || !showSuggestions) return;
        setDismissed(true);
        inputRef.current?.focus();
    }} onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        clearTimeout(blurTimer.current);
        blurTimer.current = setTimeout(() => setIsFocused(false), 200);
    }} onFocus={() => clearTimeout(blurTimer.current)}>
      <div className={`transition-all duration-500 ${isFocused ? 'scale-[1.02]' : ''}`}>
        <form 
          onSubmit={handleSearch} 
          className={`
            relative flex items-center w-full h-[52px] 
            rounded-full border 
            transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)]
            ${isDarkMode 
              ? `border-white/30 ${isFocused ? 'bg-black/90 border-white/60 shadow-[0_30px_60px_-15px_rgba(0,0,0,1)]' : 'bg-black/60 hover:border-white/50 shadow-xl'}`
              : `border-slate-200 ${isFocused ? 'bg-white border-blue-400 shadow-[0_20px_40px_-10px_rgba(31,38,135,0.18)]' : 'bg-white/95 hover:border-slate-300 shadow-md'}`
            }
            backdrop-blur-2xl z-50 focus-within:ring-2 focus-within:ring-violet-400
          `}
        >
          <div className="pl-5 pr-3 flex items-center justify-center">
            <span aria-hidden="true" className={`material-symbols-outlined !text-[22px] transition-all duration-500 ${isFocused ? (isDarkMode ? 'text-white scale-110' : 'text-blue-600 scale-110') : (isDarkMode ? 'text-white/40' : 'text-slate-400')}`}>search</span>
          </div>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={listOpen}
            aria-controls="busca-sugestoes"
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? `busca-opcao-${activeIndex}` : undefined}
            autoComplete="off"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(-1); setDismissed(false); }}
            onFocus={() => setIsFocused(true)}
            aria-label="Pesquisar ou digitar um endereço"
            onKeyDown={handleKeyDown}
            className={`flex-grow bg-transparent border-none outline-none text-[16px] h-full font-medium ${isDarkMode ? 'text-white placeholder-white/60' : 'text-slate-800 placeholder-slate-500'}`}
            placeholder={isListening ? "Ouvindo..." : "Pesquisar com o seu buscador ou digitar um endereço"}
          />

          <div className="flex items-center pr-3 gap-1 h-full">
            {query && (
              <button type="button" aria-label="Limpar busca" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className={`w-8 h-8 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-full transition-opacity ${isDarkMode ? 'text-white/70' : 'text-slate-500'}`}><span aria-hidden="true" className="material-symbols-outlined !text-[20px]">close</span></button>
            )}
            <button type="button" aria-label={isListening ? 'Ouvindo' : 'Buscar por voz'} className={`w-8 h-8 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 transition-all rounded-full ${isListening ? 'bg-red-500 text-white animate-pulse' : (isDarkMode ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100')}`} onClick={toggleVoiceSearch}><span aria-hidden="true" className="material-symbols-outlined !text-[20px]">{isListening ? 'mic_off' : 'mic'}</span></button>
            
             {hasKey && (
               <button
                  type="button"
                  onClick={handleAiSearch}
                  className="ml-2 h-9 px-3 flex items-center gap-1.5 rounded-full bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
               >
                  <span className="material-symbols-outlined !text-[16px]" aria-hidden="true">auto_awesome</span>
                  Perguntar à IA
               </button>
             )}
          </div>
        </form>

        {notice && <p role="alert" className={`mt-2 px-5 text-xs ${isDarkMode ? 'text-white/80' : 'text-slate-700'}`}>{notice}</p>}

        <p role="status" className="sr-only">{listOpen ? `${suggestions.length} ${suggestions.length === 1 ? 'sugestão' : 'sugestões'}` : ''}</p>

        {showSuggestions && (
          <div className={`absolute top-full mt-3 left-0 w-full py-2 rounded-3xl border shadow-2xl overflow-hidden backdrop-blur-3xl ${isDarkMode ? 'bg-black/90 border-white/20' : 'bg-white border-slate-200'}`}>
            <div role="listbox" id="busca-sugestoes" aria-label="Sugestões">
            {suggestions.map((s, i) => (
                <div
                  role="option"
                  id={`busca-opcao-${i}`}
                  aria-selected={i === activeIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  key={i}
                  className={`cursor-pointer w-full text-left px-5 py-3 flex items-center gap-4 ${i === activeIndex ? (isDarkMode ? 'bg-white/20 ring-2 ring-inset ring-violet-400' : 'bg-slate-100 ring-2 ring-inset ring-violet-500') : (isDarkMode ? 'hover:bg-white/5' : 'hover:bg-slate-50')}`}
                  onClick={() => handleSearch(undefined, s.text, s.url)}
                >
                  <span aria-hidden="true" className={`material-symbols-outlined !text-[18px] ${isDarkMode ? 'text-white/70' : 'text-slate-500'}`}>{s.type === 'bookmark' ? 'bookmark' : 'link'}</span>
                  <span className="flex flex-col overflow-hidden">
                      <span className={`text-sm truncate ${isDarkMode ? 'text-white' : 'text-slate-900'} ${i === activeIndex ? 'font-bold' : 'font-medium'}`}>{s.text}</span>
                      <span className={`text-[11px] truncate ${isDarkMode ? 'text-white/70' : 'text-slate-500'}`}>{s.url}</span>
                  </span>
                </div>
            ))}
            </div>
            {!hasBookmarks && canAskBookmarks && (
              <button type="button" onClick={enableBookmarks} className={`mx-4 my-1 px-3 h-8 rounded-full border text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${isDarkMode ? 'border-white/30 text-white/90 hover:bg-white/10' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}>
                Incluir meus favoritos na busca
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
