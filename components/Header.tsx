
import React, { useState, useRef, useEffect } from 'react';
import { AppsMenu } from './AppsMenu';
import { SettingsMenu } from './SettingsMenu';
import { ThemeId, QuickLink, ClockConfig, AnimationStyle, ModuleConfig, ModuleId, ModuleMode, IslandConfig } from '../types';
import { uiSounds } from '../services/soundService';

interface HeaderProps {
  currentTheme?: ThemeId;
  setTheme?: (theme: ThemeId) => void;
  isDarkMode?: boolean;
  
  quickLinks?: QuickLink[];
  showQuickLinks?: boolean;
  setShowQuickLinks?: (show: boolean) => void;
  onAddLink?: (name: string, url: string, icon?: string) => void;
  onRemoveLink?: (id: string) => void;
  onReorderLink?: (id: string, direction: 'up' | 'down') => void;

  moduleConfig: ModuleConfig;
  setModuleConfig: (config: ModuleConfig) => void;
  
  islandConfig: IslandConfig;
  setIslandConfig: (config: IslandConfig) => void;

  clockConfig?: ClockConfig;
  setClockConfig?: (config: ClockConfig) => void;

  animationOverride?: AnimationStyle;
  setAnimationOverride?: (anim: AnimationStyle) => void;

  toggleFocusMode?: () => void;
  focusMode?: boolean;
  
  toggleZenMode?: () => void;
  zenMode?: boolean;

  userName?: string;
  setUserName?: (name: string) => void;

  onRestartTour?: () => void;
  onImportTopSites?: () => Promise<string>;

  blurStrength?: number;
  setBlurStrength?: (val: number) => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    currentTheme, 
    setTheme, 
    isDarkMode = true, 
    quickLinks,
    showQuickLinks,
    setShowQuickLinks,
    onAddLink,
    onRemoveLink,
    onReorderLink,
    moduleConfig,
    setModuleConfig,
    islandConfig,
    setIslandConfig,
    clockConfig,
    setClockConfig,
    animationOverride,
    setAnimationOverride,
    toggleFocusMode,
    focusMode = false,
    toggleZenMode,
    zenMode = false,
    userName = '',
    setUserName,
    onRestartTour,
    onImportTopSites,
    blurStrength,
    setBlurStrength
}) => {
  const [isAppsOpen, setIsAppsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const [settingsTab, setSettingsTab] = useState<string | undefined>(undefined);

  useEffect(() => {
    const openSettings = (event: Event) => {
      setSettingsTab((event as CustomEvent).detail?.tab);
      setIsAppsOpen(false);
      setIsSettingsOpen(true);
    };
    window.addEventListener('lumina-open-settings', openSettings);
    return () => window.removeEventListener('lumina-open-settings', openSettings);
  }, []);

  useEffect(() => {
    if (!isAppsOpen && !isSettingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const host = isSettingsOpen ? settingsRef.current : appsRef.current;
      setIsSettingsOpen(false);
      setIsAppsOpen(false);
      host?.querySelector('button')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isAppsOpen, isSettingsOpen]);

  const appsRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusMode) {
        setIsAppsOpen(false);
        setIsSettingsOpen(false);
    }
  }, [focusMode]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (appsRef.current && !appsRef.current.contains(target)) setIsAppsOpen(false);
      if (settingsRef.current && !settingsRef.current.contains(target)) setIsSettingsOpen(false);
    };

    if (isAppsOpen || isSettingsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAppsOpen, isSettingsOpen]);

  const iconColor = isDarkMode ? 'text-white/80 group-hover:text-white' : 'text-slate-600 group-hover:text-white';
  const activeIconColor = isDarkMode ? 'text-white' : 'text-slate-900';
  
  const hoverBg = isDarkMode 
    ? 'hover:bg-white/20 hover:border-white/40 border border-white/10' 
    : 'hover:bg-slate-800 hover:shadow-lg border border-transparent';
    
  const activeBg = isDarkMode 
    ? 'bg-white/30 border-white/50 border' 
    : 'bg-slate-200 border-black/20 border';

  return (
    <header 
        className={`
            absolute top-4 right-6 z-50 flex flex-col items-end gap-4 transition-all duration-700
            ${focusMode ? 'opacity-0 pointer-events-none -translate-y-4' : 'opacity-100 pointer-events-auto translate-y-0'}
        `}
    >
        <div className="flex items-center gap-2 animate-[fadeIn_1s_ease-out] pointer-events-auto">
          
          <div className="relative" ref={settingsRef} id="header-settings-btn">
              <button 
                onClick={() => { setSettingsTab(undefined); setIsSettingsOpen(!isSettingsOpen); setIsAppsOpen(false); }}
                aria-label="Configurações"
                aria-expanded={isSettingsOpen}
                className={`p-3 rounded-full transition-all duration-300 group focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 flex items-center justify-center ${isSettingsOpen ? `${activeBg} rotate-90` : `${hoverBg} hover:rotate-45`}`}
                title="Configurações"
              >
                 <span className={`material-symbols-outlined !text-[24px] transition-colors ${isSettingsOpen ? activeIconColor : iconColor}`}>settings</span>
              </button>

              {isSettingsOpen && currentTheme && setTheme && (
                <div className="absolute top-full right-0 mt-4 origin-top-right animate-[fadeIn_0.2s_ease-out] z-50">
                   <SettingsMenu 
                     initialTab={settingsTab}
                     onClose={() => { setIsSettingsOpen(false); settingsRef.current?.querySelector('button')?.focus(); }}
                     onImportTopSites={onImportTopSites}
                     currentTheme={currentTheme} 
                     setTheme={setTheme} 
                     isDarkMode={isDarkMode} 
                     quickLinks={quickLinks || []}
                     showQuickLinks={!!showQuickLinks}
                     setShowQuickLinks={setShowQuickLinks || (() => {})}
                     onAddLink={onAddLink || (() => {})}
                     onRemoveLink={onRemoveLink || (() => {})}
                     onReorderLink={onReorderLink || (() => {})}
                     moduleConfig={moduleConfig}
                     setModuleConfig={setModuleConfig}
                     islandConfig={islandConfig}
                     setIslandConfig={setIslandConfig}
                     clockConfig={clockConfig}
                     setClockConfig={setClockConfig || (() => {})}
                     animationOverride={animationOverride ?? 'auto'}
                     setAnimationOverride={setAnimationOverride || (() => {})}
                     toggleFocusMode={toggleFocusMode || (() => {})}
                     focusMode={focusMode}
                     toggleZenMode={toggleZenMode}
                     zenMode={zenMode}
                     userName={userName}
                     setUserName={setUserName}
                     onRestartTour={onRestartTour}
                     blurStrength={blurStrength}
                     setBlurStrength={setBlurStrength}
                   />
                </div>
              )}
          </div>

          <div className="relative" ref={appsRef} id="header-apps-btn">
            <button 
              onClick={() => { setIsAppsOpen(!isAppsOpen); setIsSettingsOpen(false); }}
              aria-label="Atalhos"
              aria-expanded={isAppsOpen}
              className={`p-3 rounded-full transition-all duration-300 group focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 flex items-center justify-center ${isAppsOpen ? activeBg : hoverBg}`}
              title="Atalhos"
            >
              <span className={`material-symbols-outlined !text-[24px] transition-colors ${isAppsOpen ? activeIconColor : iconColor}`}>apps</span>
            </button>

            {isAppsOpen && (
              <div className="absolute top-full right-0 mt-4 origin-top-right animate-[fadeIn_0.2s_ease-out] z-50">
                <AppsMenu isDarkMode={isDarkMode} />
              </div>
            )}
          </div>

          <div
            aria-hidden="true"
            title={userName || undefined}
            className={`ml-2 h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold ${isDarkMode ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-800'}`}
          >
            {(userName.trim() || 'Visitante').split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('')}
          </div>
        </div>
    </header>
  );
};
