
import React, { useState, useEffect, useRef } from 'react';
import { GlassCard } from './GlassCard';
import { ThemeId, QuickLink, ClockConfig, AnimationStyle, ModuleConfig, ModuleId, IslandConfig, IslandAppId } from '../types';
import { storage, STORAGE_KEYS } from '../services/storageService';
import { uiSounds, refreshSoundSettings } from '../services/soundService';

declare var chrome: any;

interface SettingsMenuProps {
  currentTheme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  isDarkMode: boolean;
  quickLinks: QuickLink[];
  showQuickLinks: boolean;
  setShowQuickLinks: (show: boolean) => void;
  onAddLink: (name: string, url: string, icon?: string) => void;
  onRemoveLink: (id: string) => void;
  onRemoveLinkFromList?: (id: string) => void;
  onReorderLink: (id: string, direction: 'up' | 'down') => void;
  moduleConfig: ModuleConfig;
  setModuleConfig: (config: ModuleConfig) => void;
  islandConfig: IslandConfig;
  setIslandConfig: (config: IslandConfig) => void;
  clockConfig?: ClockConfig;
  setClockConfig?: (config: ClockConfig) => void;
  animationOverride: AnimationStyle;
  setAnimationOverride: (anim: AnimationStyle) => void;
  toggleFocusMode: () => void;
  focusMode?: boolean;
  toggleZenMode?: () => void;
  zenMode?: boolean;
  userName?: string;
  setUserName?: (name: string) => void;
  onRestartTour?: () => void;
  blurStrength?: number;
  setBlurStrength?: (val: number) => void;
  initialTab?: string;
  onClose?: () => void;
  onImportTopSites?: () => Promise<string>;
}

const APP_VERSION: string = typeof chrome !== 'undefined' && chrome.runtime?.getManifest
  ? chrome.runtime.getManifest().version
  : 'dev';

const TABS: TabOption[] = ['general', 'visual', 'widgets', 'island', 'ia'];

type TabOption = 'general' | 'visual' | 'widgets' | 'island' | 'ia';

const TAB_LABELS: Record<TabOption, string> = { general: 'Geral', visual: 'Visual', widgets: 'Widgets', island: 'Ilha', ia: 'IA' };

const MODULE_MODES = [['off', 'Desligado'], ['widget', 'Fixo'], ['carousel', 'Rodízio']] as const;

const THEME_LABELS: Record<ThemeId, string> = {
  liquid: 'Liquid',
  default: 'Magma',
  fresh: 'Candy', 
  nordic: 'Arctic',
  chroma: 'Grid',
  waves: 'Ocean',
  minimal: 'Glass',
  holo: 'Aurora',
  retro: 'Ballpit',
  mix: 'Shuffle',
  weather: 'Tempo',
  book: 'Space'
};

const THEME_PREVIEWS: Record<ThemeId, string> = {
  liquid: 'linear-gradient(135deg, #000 0%, #1e1b4b 40%, #4338ca 70%, #ec4899 100%)',
  default: 'radial-gradient(circle at 50% 120%, #f55702 0%, #7c2d12 40%, #000 80%)',
  nordic: 'linear-gradient(to top, #1e90ff 0%, #39d24a 100%)',
  fresh: 'linear-gradient(135deg, #d8b4fe 0%, #f0abfc 50%, #86efac 100%)', 
  chroma: 'linear-gradient(135deg, #2e1065 0%, #000000 50%, #c026d3 100%)',
  waves: 'linear-gradient(180deg, #22d3ee 0%, #0ea5e9 50%, #1e3a8a 100%)',
  minimal: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)',
  holo: 'linear-gradient(90deg, #3A29FF, #FF94B4, #22c55e)',
  retro: 'radial-gradient(circle at 30% 30%, #ef4444 0%, #ef4444 20%, transparent 21%), radial-gradient(circle at 70% 60%, #3b82f6 0%, #3b82f6 20%, transparent 21%), radial-gradient(circle at 40% 80%, #eab308 0%, #eab308 20%, transparent 21%), #111',
  book: 'radial-gradient(circle, #fff 0.5px, transparent 0.5px) 0 0 / 8px 8px, #000',
  mix: 'conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)',
  weather: 'linear-gradient(to bottom, #60a5fa 0%, #bfdbfe 50%, #eff6ff 100%)',
};

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ 
    currentTheme, setTheme, isDarkMode, 
    quickLinks, showQuickLinks, setShowQuickLinks,
    moduleConfig, setModuleConfig, islandConfig, setIslandConfig,
    clockConfig, setClockConfig, animationOverride, setAnimationOverride,
    toggleFocusMode, focusMode = false, toggleZenMode, zenMode = false,
    userName = '', setUserName, onRestartTour, blurStrength = 45, setBlurStrength,
    initialTab, onClose, onImportTopSites
}) => {
  const [activeTab, setActiveTab] = useState<TabOption>('general');
  const [dataMessage, setDataMessage] = useState('');
  const [confirmErase, setConfirmErase] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      dialogRef.current?.focus();
  }, []);

  useEffect(() => {
      if (initialTab && (TABS as string[]).includes(initialTab)) setActiveTab(initialTab as TabOption);
  }, [initialTab]);

  const [bookmarksAllowed, setBookmarksAllowed] = useState(false);

  useEffect(() => {
      let alive = true;
      if (typeof chrome !== 'undefined' && chrome.permissions) {
          chrome.permissions.contains({ permissions: ['bookmarks'] }, (ok: boolean) => { if (alive) setBookmarksAllowed(!!ok); });
      }
      return () => { alive = false; };
  }, []);

  const removePermissions = async (permissions: string[]) => {
      if (typeof chrome === 'undefined' || !chrome.permissions) return false;
      try {
          return await new Promise<boolean>(resolve => chrome.permissions.remove({ permissions }, (removed: boolean) => resolve(!chrome.runtime?.lastError && !!removed)));
      } catch {
          return false;
      }
  };

  const handleStopBookmarks = async () => {
      if (await removePermissions(['bookmarks'])) {
          setBookmarksAllowed(false);
          setDataMessage('Os favoritos não são mais usados na busca.');
      } else {
          setDataMessage('Não foi possível remover o acesso aos favoritos.');
      }
  };

  const handleExport = async () => {
      const data = JSON.parse(await storage.exportAll());
      delete data[STORAGE_KEYS.USER_API_KEY];
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'dynamic-glass-dados.json';
      anchor.click();
      URL.revokeObjectURL(url);
      setDataMessage('Arquivo gerado. A chave de API não é incluída.');
  };

  const handleErase = async () => {
      if (!confirmErase) {
          setConfirmErase(true);
          return;
      }
      await removePermissions(['bookmarks', 'topSites']);
      await storage.clear();
      location.reload();
  };

  const [soundEnabled, setSoundEnabled] = useState(true);
  
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savedKeyMasked, setSavedKeyMasked] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  useEffect(() => {
      storage.get<boolean>(STORAGE_KEYS.UI_SOUNDS).then(enabled => setSoundEnabled(enabled !== false));
      
      storage.get<string>(STORAGE_KEYS.USER_API_KEY).then(key => {
          if (key) {
              setSavedKeyMasked('••••' + key.slice(-4));
              setShowKeyInput(false);
          } else {
              setShowKeyInput(true);
          }
      });
  }, []);

  const handleSaveApiKey = async () => {
      uiSounds.click();
      if (!apiKeyInput.trim()) return;
      
      await storage.set(STORAGE_KEYS.USER_API_KEY, apiKeyInput.trim());
      setSavedKeyMasked('••••' + apiKeyInput.trim().slice(-4));
      setApiKeyInput('');
      setShowKeyInput(false);
      
      window.dispatchEvent(new Event('lumina-apikey-changed'));
      uiSounds.success();
  };

  const handleClearApiKey = async () => {
      uiSounds.click();
      await storage.remove(STORAGE_KEYS.USER_API_KEY);
      setSavedKeyMasked('');
      setShowKeyInput(true);
      window.dispatchEvent(new Event('lumina-apikey-changed'));
  };

  const handleSoundToggle = () => { 
      const newState = !soundEnabled; 
      setSoundEnabled(newState); 
      storage.set(STORAGE_KEYS.UI_SOUNDS, newState).then(() => {
          refreshSoundSettings();
          if (newState) uiSounds.toggleOn(); else uiSounds.toggleOff();
      });
  };

  const styles = {
    text: isDarkMode ? 'text-white' : 'text-slate-900',
    textDim: isDarkMode ? 'text-white/70' : 'text-slate-500',
    input: isDarkMode ? 'bg-black/40 border-white/20 text-white focus:border-blue-500/50' : 'bg-white border-black/10 text-slate-900 focus:border-blue-500/50',
    action: `w-full min-h-[36px] px-4 py-2 rounded-xl text-xs font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${isDarkMode ? 'text-white border-white/15 bg-white/10 hover:bg-white/20' : 'text-slate-900 border-black/10 bg-black/5 hover:bg-black/10'}`,
    divider: isDarkMode ? 'border-white/10' : 'border-black/5',
    tabActive: isDarkMode ? 'bg-white/20 text-white border-white/30' : 'bg-white text-blue-600 shadow-sm border-black/5',
  };

  const renderSwitch = (label: string, checked: boolean, onClick: () => void) => (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onClick} className="h-8 w-12 shrink-0 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
      <span className={`block w-12 h-6 rounded-full relative transition-all ${checked ? 'bg-blue-500' : isDarkMode ? 'bg-white/25' : 'bg-slate-400'}`}>
        <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${checked ? 'left-7' : 'left-1'}`}></span>
      </span>
    </button>
  );

  const renderModule = (id: ModuleId, label: string, modes: readonly string[] = ['off', 'widget', 'carousel']) => (
    <div className={`flex items-center justify-between gap-2 py-2 border-b ${styles.divider}`}>
      <span className={`text-xs font-medium ${styles.text}`}>{label}</span>
      <div role="radiogroup" aria-label={label} className={`flex shrink-0 rounded-xl border p-0.5 ${styles.divider}`}>
        {MODULE_MODES.filter(([mode]) => modes.includes(mode)).map(([mode, text]) => (
          <label key={mode} className="cursor-pointer">
            <input type="radio" name={`modo-${id}`} className="sr-only peer" checked={moduleConfig[id] === mode} onChange={() => { uiSounds.click(); setModuleConfig({ ...moduleConfig, [id]: mode }); }} />
            <span className={`flex items-center h-8 px-2 rounded-lg text-[11px] font-semibold border peer-focus-visible:ring-2 peer-focus-visible:ring-violet-400 ${moduleConfig[id] === mode ? styles.tabActive : `border-transparent ${styles.textDim}`}`}>{text}</span>
          </label>
        ))}
      </div>
    </div>
  );

  const renderIslandApp = (id: IslandAppId, label: string) => {
    const isEnabled = islandConfig.enabledApps.includes(id);
    return (
      <div className={`flex items-center justify-between py-2 border-b ${styles.divider}`}>
        <span className={`text-xs font-medium ${styles.text}`}>{label}</span>
        {renderSwitch(label, isEnabled, () => {
          uiSounds.click();
          setIslandConfig({ ...islandConfig, enabledApps: isEnabled ? islandConfig.enabledApps.filter(app => app !== id) : [...islandConfig.enabledApps, id] });
        })}
      </div>
    );
  };

  const handleDialogKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex="0"]')).filter(el => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked));
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleTabKeys = (e: React.KeyboardEvent) => {
    const at = TABS.indexOf(activeTab);
    const next = e.key === 'ArrowRight' ? (at + 1) % TABS.length
      : e.key === 'ArrowLeft' ? (at + TABS.length - 1) % TABS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? TABS.length - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    setActiveTab(TABS[next]);
    dialogRef.current?.querySelector<HTMLElement>(`#ajustes-aba-${TABS[next]}`)?.focus();
  };

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Ajustes" tabIndex={-1} onKeyDown={handleDialogKeyDown} className="outline-none">
    <GlassCard isDarkMode={isDarkMode} className="w-[420px] h-[640px] max-h-[calc(100vh-100px)] !p-0 overflow-hidden shadow-2xl backdrop-blur-[60px] border-white/20">
      <div className="flex flex-col h-full">
        <div className={`p-6 border-b ${styles.divider} bg-white/[0.03]`}>
          <div className="flex justify-between items-center mb-6">
            <h2 className={`text-xl font-bold tracking-tight ${styles.text}`}>Ajustes</h2>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-mono ${styles.textDim}`}>v{APP_VERSION}</span>
              <button type="button" onClick={onClose} aria-label="Fechar ajustes" className={`w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${styles.text}`}>
                <span className="material-symbols-outlined !text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          </div>
          <div role="tablist" aria-label="Seções dos ajustes" onKeyDown={handleTabKeys} className="flex p-1 bg-black/20 rounded-2xl border border-white/5">
            {TABS.map(t => (
              <button key={t} type="button" role="tab" id={`ajustes-aba-${t}`} aria-selected={activeTab === t} aria-controls="ajustes-painel" tabIndex={activeTab === t ? 0 : -1} onClick={() => setActiveTab(t)} className={`flex-1 h-8 text-xs font-bold rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${activeTab === t ? styles.tabActive : `border-transparent ${styles.textDim}`}`}>
                {TAB_LABELS[t]}
              </button>
            ))}
          </div>
        </div>
        <div role="tabpanel" id="ajustes-painel" aria-labelledby={`ajustes-aba-${activeTab}`} tabIndex={0} className="flex-1 overflow-y-auto px-6 py-4 glass-scroll focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400">
          {activeTab === 'general' && (
            <div className="space-y-8 animate-[fadeIn_0.4s]">
              <div className="space-y-4">
                 <h3 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim}`}>Preferências</h3>
                 
                 <div className={`flex items-center justify-between p-4 rounded-2xl bg-black/10 border ${styles.divider}`}>
                    <div className="flex flex-col">
                        <span className={`text-sm font-medium ${styles.text}`}>Sons da Interface</span>
                        <span className={`text-[11px] ${styles.textDim}`}>Cliques e efeitos sonores</span>
                    </div>
                    {renderSwitch('Sons da Interface', soundEnabled, handleSoundToggle)}
                 </div>

                 <div className={`flex items-center justify-between p-4 rounded-2xl bg-black/10 border ${styles.divider}`}>
                    <div className="flex flex-col">
                        <span className={`text-sm font-medium ${styles.text}`}>Atalhos Rápidos</span>
                        <span className={`text-[11px] ${styles.textDim}`}>Exibir dock de links no centro</span>
                    </div>
                    {renderSwitch('Atalhos Rápidos', showQuickLinks, () => { uiSounds.click(); setShowQuickLinks(!showQuickLinks); })}
                 </div>

                 <div className={`flex items-center justify-between p-4 rounded-2xl bg-black/10 border ${styles.divider}`}>
                    <div className="flex flex-col">
                        <span className={`text-sm font-medium ${styles.text}`}>Guia de Usuário</span>
                        <span className={`text-[11px] ${styles.textDim}`}>Reiniciar o tour interativo</span>
                    </div>
                    <div className="pr-2">
                        <button type="button" onClick={onRestartTour} className={`h-8 px-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 text-[11px] font-bold uppercase bg-white/10 hover:bg-white/20 transition-all ${styles.text} border border-white/5`}>Iniciar</button>
                    </div>
                 </div>
              </div>

              <div className="space-y-2">
                 <h3 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim}`}>Seus dados</h3>
                 {onImportTopSites && (
                    <button type="button" onClick={() => onImportTopSites().then(setDataMessage)} className={`${styles.action}`}>Importar sites mais visitados</button>
                 )}
                 <button type="button" onClick={handleExport} className={styles.action}>Exportar meus dados</button>
                 {bookmarksAllowed && (
                    <button type="button" onClick={handleStopBookmarks} className={styles.action}>Parar de usar favoritos na busca</button>
                 )}
                 <button type="button" onClick={handleErase} className={`${styles.action} ${confirmErase ? '!bg-red-700 !text-white' : ''}`}>
                    {confirmErase ? 'Confirmar: apagar tudo' : 'Apagar todos os meus dados'}
                 </button>
                 {confirmErase && (
                    <button type="button" onClick={() => setConfirmErase(false)} className={styles.action}>Cancelar</button>
                 )}
                 <a href="privacidade.html" target="_blank" rel="noreferrer" className={`${styles.action} block text-center`}>Privacidade</a>
                 <p role="status" className={`text-[11px] ${styles.textDim}`}>{dataMessage}</p>
              </div>
            </div>
          )}

          {activeTab === 'visual' && (
            <div className="space-y-8 animate-[fadeIn_0.4s]">
              <div className="space-y-4">
                <h3 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim}`}>Temas Líquidos</h3>
                <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                  {(['liquid', 'default', 'nordic', 'fresh', 'chroma', 'waves', 'minimal', 'holo', 'retro', 'book'] as ThemeId[]).map(t => (
                    <div key={t} className="flex flex-col items-center gap-1.5 group">
                      <button 
                        type="button"
                        aria-label={`Tema ${THEME_LABELS[t]}`}
                        aria-pressed={currentTheme === t}
                        onClick={() => setTheme(t)} 
                        className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 w-full aspect-[2.2/1] rounded-full border-2 transition-all relative overflow-hidden ${currentTheme === t ? 'border-blue-500 scale-105 shadow-[0_0_12px_rgba(59,130,246,0.4)]' : 'border-white/10 opacity-80 hover:opacity-100 hover:scale-105'}`}
                      >
                        <div 
                          className="absolute inset-0 transition-transform duration-500 group-hover:scale-110 rounded-full" 
                          style={{ background: THEME_PREVIEWS[t] }} 
                        />
                        <div className="absolute inset-0 rounded-full shadow-[inset_0_2px_4px_rgba(255,255,255,0.1),inset_0_-2px_4px_rgba(0,0,0,0.2)] pointer-events-none" />
                        {currentTheme === t && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[1px] rounded-full">
                                <span aria-hidden="true" className="material-symbols-outlined text-white !text-[14px] font-bold">check</span>
                            </div>
                        )}
                      </button>
                      <span className={`text-[11px] font-semibold text-center leading-tight transition-colors w-full ${currentTheme === t ? (isDarkMode ? 'text-blue-300' : 'text-blue-700') : styles.textDim}`}>{THEME_LABELS[t]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'widgets' && (
            <div className="space-y-4 animate-[fadeIn_0.4s]">
              <h3 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim} mb-2 block`}>Gerenciar Módulos</h3>
              <div className="space-y-1">
                {renderModule('weather', 'Clima & Tempo', ['off', 'widget'])}
                {renderModule('planner', 'Planejador Unificado')}
                {renderModule('quote', 'Inspiração Diária')}
                {renderModule('reminders', 'Lembretes', ['off', 'widget'])}
                {renderModule('soundscapes', 'Sons')}
                {renderModule('horoscope', 'Horóscopo')}
                {renderModule('tech', 'Curiosidade')}
                {renderModule('breathe', 'Respiração')}
              </div>
            </div>
          )}
          {activeTab === 'island' && (
            <div className="space-y-4 animate-[fadeIn_0.4s]">
              <h3 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim} mb-2 block`}>Configurar a ilha</h3>
              <div className="space-y-1">
                {renderIslandApp('focus-timer', 'Timer de Foco')}
                {renderIslandApp('calendar', 'Agenda')}
                {renderIslandApp('calculator', 'Calculadora Rápida')}
                {renderIslandApp('camera', 'Espelho (câmera)')}
                {renderIslandApp('translate', 'Tradutor')}
              </div>
            </div>
          )}
          {activeTab === 'ia' && (
            <div className="space-y-6 animate-[fadeIn_0.4s]">
              <div className="p-5 rounded-3xl bg-blue-500/5 border border-blue-500/20 flex flex-col gap-4 text-center">
                 <div className="w-14 h-14 rounded-full bg-blue-600/20 flex items-center justify-center mx-auto">
                    <span aria-hidden="true" className="material-symbols-outlined !text-[28px] text-blue-400">key</span>
                 </div>
                 <div className="space-y-2">
                    <h3 className={`text-sm font-bold ${styles.text}`}>Chave de API do Gemini</h3>
                    <p className={`text-[11px] ${styles.textDim} leading-relaxed`}>
                        Para usar os recursos de Inteligência Artificial, insira sua chave gratuita ou paga do Google AI Studio.
                    </p>
                 </div>

                 {!showKeyInput ? (
                     <div className="flex items-center justify-between p-3 bg-black/20 rounded-xl border border-white/10">
                         <div className="flex flex-col items-start">
                             <span className="text-[11px] uppercase font-bold text-green-400 tracking-widest">Chave Ativa</span>
                             <span className={`text-[11px] font-mono ${styles.textDim}`}>{savedKeyMasked}</span>
                         </div>
                         <button type="button" aria-label="Remover chave" onClick={handleClearApiKey} className={`w-8 h-8 flex items-center justify-center rounded-full hover:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${styles.textDim}`}>
                             <span aria-hidden="true" className="material-symbols-outlined !text-[16px]">delete</span>
                         </button>
                     </div>
                 ) : (
                     <div className="flex flex-col gap-3">
                        <div className="relative">
                            <input 
                                type="password" 
                                aria-label="Chave de API do Gemini"
                                value={apiKeyInput}
                                onChange={(e) => setApiKeyInput(e.target.value)}
                                placeholder="Cole sua chave aqui..."
                                className={`w-full pl-4 pr-10 py-3 rounded-xl outline-none text-xs font-mono transition-all focus-visible:ring-2 focus-visible:ring-violet-400 ${styles.input}`}
                            />
                            <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-white/20 !text-[16px]">vpn_key</span>
                        </div>
                        <button 
                            onClick={handleSaveApiKey}
                            disabled={!apiKeyInput.trim()}
                            className={`w-full py-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 font-bold text-[11px] uppercase tracking-[0.1em] transition-all ${apiKeyInput.trim() ? 'bg-blue-600 text-white shadow-lg hover:bg-blue-500' : 'bg-white/10 text-white/60 cursor-not-allowed'}`}
                        >
                            Salvar Chave
                        </button>
                        
                        <a 
                            href="https://aistudio.google.com/app/apikey" 
                            target="_blank" 
                            rel="noreferrer"
                            className={`min-h-[32px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 text-[11px] font-bold hover:underline flex items-center justify-center gap-1 ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}
                        >
                            Obter chave no Google AI Studio <span aria-hidden="true" className="material-symbols-outlined !text-[12px]">open_in_new</span>
                        </a>
                     </div>
                 )}
              </div>

              <div className="p-4 rounded-2xl bg-black/10 border border-white/5 space-y-3">
                  <h4 className={`text-[11px] font-bold uppercase tracking-widest ${styles.textDim}`}>Privacidade</h4>
                  <ul className="space-y-2">
                      <li className="flex gap-2 text-[11px] leading-relaxed opacity-80">
                        <span className="text-blue-400">•</span>
                        <span>Sua chave é armazenada apenas no seu navegador localmente.</span>
                      </li>
                      <li className="flex gap-2 text-[11px] leading-relaxed opacity-80">
                        <span className="text-blue-400">•</span>
                        <span>
                            Quando você clica em um recurso de IA, enviamos ao Google Gemini só o necessário: a sua pergunta e as últimas mensagens da mesma conversa, o texto a traduzir, o signo (no horóscopo) ou, no planejador, as tarefas, os títulos dos eventos do dia e a quantidade de tarefas concluídas. Nada é enviado sem você clicar.
                        </span>
                      </li>
                  </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
    </div>
  );
};
