
import React, { useState, useMemo } from 'react';
import { GlassCard } from './GlassCard';

interface AppItem {
  id: string;
  name: string;
  url: string;
  icon: string;
}

interface AppsMenuProps {
  isDarkMode?: boolean;
}

const categories = [
  {
    title: "Essenciais",
    items: [
      { id: 'search', name: 'Google', url: 'https://www.google.com/', icon: 'search' },
      { id: 'gmail', name: 'Gmail', url: 'https://mail.google.com/mail/u/0/#inbox', icon: 'mail' },
      { id: 'drive', name: 'Drive', url: 'https://drive.google.com/drive/u/0/my-drive', icon: 'add_to_drive' },
      { id: 'calendar', name: 'Agenda', url: 'https://calendar.google.com/calendar/u/0/r', icon: 'calendar_month' },
      { id: 'maps', name: 'Maps', url: 'https://www.google.com/maps', icon: 'map' },
      { id: 'photos', name: 'Fotos', url: 'https://photos.google.com/', icon: 'photo_library' },
    ]
  },
  {
    title: "Produtividade",
    items: [
      { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', icon: 'auto_awesome' },
      { id: 'docs', name: 'Docs', url: 'https://docs.google.com/document/u/0/', icon: 'description' },
      { id: 'sheets', name: 'Planilhas', url: 'https://docs.google.com/spreadsheets/u/0/', icon: 'table_chart' },
      { id: 'slides', name: 'Apresent.', url: 'https://docs.google.com/presentation/u/0/', icon: 'co_present' },
      { id: 'meet', name: 'Meet', url: 'https://meet.google.com/', icon: 'videocam' },
      { id: 'keep', name: 'Keep', url: 'https://keep.google.com/u/0/', icon: 'lightbulb' },
    ]
  },
  {
    title: "Explorar",
    items: [
      { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/', icon: 'smart_display' },
      { id: 'news', name: 'Notícias', url: 'https://news.google.com/', icon: 'newspaper' },
      { id: 'play', name: 'Play Store', url: 'https://play.google.com/store', icon: 'shop' },
      { id: 'translate', name: 'Tradutor', url: 'https://translate.google.com/', icon: 'translate' },
      { id: 'earth', name: 'Earth', url: 'https://earth.google.com/web/', icon: 'public' },
      { id: 'arts', name: 'Arts', url: 'https://artsandculture.google.com/', icon: 'palette' },
    ]
  },
  {
    title: "Utilitários",
    items: [
      { id: 'account', name: 'Conta', url: 'https://myaccount.google.com/', icon: 'account_circle' },
      { id: 'contacts', name: 'Contatos', url: 'https://contacts.google.com/', icon: 'contacts' },
      { id: 'chat', name: 'Chat', url: 'https://chat.google.com/', icon: 'chat' },
      { id: 'finance', name: 'Finanças', url: 'https://www.google.com/finance/', icon: 'show_chart' },
      { id: 'shopping', name: 'Shopping', url: 'https://shopping.google.com/', icon: 'shopping_bag' },
      { id: 'forms', name: 'Forms', url: 'https://docs.google.com/forms/u/0/', icon: 'checklist' },
    ]
  }
];

interface AppTileProps {
  app: AppItem;
  isDarkMode: boolean;
}

const AppTile: React.FC<AppTileProps> = ({ app, isDarkMode }) => {
  const containerClasses = isDarkMode 
    ? 'bg-gradient-to-br from-white/20 to-white/10 border border-white/50 group-hover:border-white/70 group-hover:from-white/30 group-hover:to-white/20' 
    : 'bg-gradient-to-br from-white/90 to-white/70 border border-black/10 group-hover:border-black/30 group-hover:from-white group-hover:to-white/80 shadow-sm';
    
  const textColor = isDarkMode ? 'text-white/90 group-hover:text-white' : 'text-slate-700 group-hover:text-slate-900';
  
  const iconColor = isDarkMode ? 'text-white/95' : 'text-slate-800';

  return (
    <a
      href={app.url}
      target="_blank"
      rel="noreferrer"
      className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 group flex flex-col items-center gap-2 p-2 rounded-2xl transition-all duration-300 active:scale-95`}
      title={app.name}
    >
      <div className={`
        relative w-14 h-14 rounded-[20px] flex items-center justify-center 
        backdrop-blur-md transition-all duration-300
        ${containerClasses}
        group-hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.3)]
        group-hover:-translate-y-1
      `}>
          <span className={`material-symbols-outlined !text-[30px] transition-transform duration-300 group-hover:scale-110 ${iconColor}`}>
            {app.icon}
          </span>
      </div>

      <span className={`text-[11px] font-medium tracking-tight text-center truncate w-full px-1 transition-colors ${textColor}`}>
          {app.name}
      </span>
    </a>
  );
};

export const AppsMenu: React.FC<AppsMenuProps> = ({ isDarkMode = true }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCategories = useMemo(() => {
    if (!searchTerm) return categories;
    const lower = searchTerm.toLowerCase();
    
    return categories.map(cat => ({
      ...cat,
      items: cat.items.filter(item => item.name.toLowerCase().includes(lower))
    })).filter(cat => cat.items.length > 0);
  }, [searchTerm]);

  const sectionTitleColor = isDarkMode ? 'text-white/70' : 'text-slate-600';
  
  const inputBg = isDarkMode 
    ? 'bg-black/40 border-white/30 text-white placeholder-white/60 focus:bg-black/60 focus:border-white/50' 
    : 'bg-white/70 border-black/15 text-slate-800 placeholder-slate-500 focus:bg-white/90 focus:border-black/30';

  const scrollbarStyles = `
    .apps-scroll {
      scrollbar-width: thin;
      scrollbar-color: ${isDarkMode ? 'rgba(255,255,255,0.4) rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.4) rgba(0,0,0,0.05)'};
    }
    .apps-scroll::-webkit-scrollbar {
      width: 10px;
    }
    .apps-scroll::-webkit-scrollbar-track {
      background: ${isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'};
      margin: 4px 0;
    }
    .apps-scroll::-webkit-scrollbar-thumb {
      background-color: ${isDarkMode ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)'};
      border-radius: 20px;
      border: 2px solid transparent;
      background-clip: content-box;
    }
    .apps-scroll::-webkit-scrollbar-thumb:hover {
      background-color: ${isDarkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)'};
    }
  `;

  return (
    <div role="dialog" aria-label="Atalhos">
    <GlassCard 
        isDarkMode={isDarkMode}
        className={`!p-0 w-[340px] max-h-[85vh] h-[520px] !rounded-[32px] origin-top-right overflow-hidden backdrop-blur-[40px] shadow-2xl border-opacity-100 ring-1 ring-white/10`}
    >
      <div className="flex flex-col h-full w-full">
        <style>{scrollbarStyles}</style>

        <div className={`flex-shrink-0 px-5 pt-5 pb-3 space-y-3 z-20 border-b transition-colors ${isDarkMode ? 'border-white/20 bg-white/[0.08]' : 'border-black/10 bg-white/50'}`}>
           <div className="flex items-center justify-between">
              <h3 className={`text-sm font-semibold pl-1 tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Atalhos</h3>
           </div>
           
           <div className="relative group">
              <div className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${isDarkMode ? 'text-white/60 group-focus-within:text-white' : 'text-slate-500 group-focus-within:text-blue-500'}`}>
                  <span aria-hidden="true" className="material-symbols-outlined !text-[20px]">search</span>
              </div>
              <input 
                  type="text" 
                  placeholder="Buscar atalho..." 
                  aria-label="Buscar atalho"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-violet-400 border transition-all backdrop-blur-md ${inputBg}`}
                  autoFocus
              />
              {searchTerm && (
                  <button 
                      type="button"
                      onClick={(e) => { setSearchTerm(''); e.currentTarget.parentElement?.querySelector('input')?.focus(); }}
                      aria-label="Limpar busca"
                      className={`absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 hover:bg-black/10 transition-colors ${isDarkMode ? 'text-white/60 hover:text-white hover:bg-white/20' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                      <span aria-hidden="true" className="material-symbols-outlined !text-[18px]">close</span>
                  </button>
              )}
           </div>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 pt-2 pb-4 apps-scroll scroll-smooth relative z-10">
          
          {filteredCategories.length > 0 ? (
              filteredCategories.map((category) => (
              <div key={category.title} className="mb-6 last:mb-2 animate-[fadeIn_0.3s_ease-out] px-2">
                  <h4 className={`px-2 mb-3 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 ${sectionTitleColor}`}>
                      {category.title}
                      <div className={`h-[1px] flex-1 ${isDarkMode ? 'bg-white/20' : 'bg-black/10'}`}></div>
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                      {category.items.map((app) => (
                          <AppTile 
                              key={app.id} 
                              app={app} 
                              isDarkMode={isDarkMode} 
                          />
                      ))}
                  </div>
              </div>
              ))
          ) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-80 pb-10">
                  <div className={`p-4 rounded-full mb-3 ${isDarkMode ? 'bg-white/10' : 'bg-black/10'}`}>
                      <span aria-hidden="true" className="material-symbols-outlined !text-[32px] opacity-50">search_off</span>
                  </div>
                  <span className="text-xs font-medium">Nenhum atalho encontrado</span>
              </div>
          )}

          <p className={`px-4 pt-1 text-[11px] leading-relaxed text-center ${isDarkMode ? 'text-white/70' : 'text-slate-600'}`}>
              Atalhos para sites do Google. Esta extensão não é do Google nem afiliada a ele.
          </p>

        </div>
      </div>
    </GlassCard>
    </div>
  );
};
