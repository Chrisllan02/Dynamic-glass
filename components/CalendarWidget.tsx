
import React, { useState, useEffect } from 'react';
import { GlassCard } from './GlassCard';
import { storage, STORAGE_KEYS } from '../services/storageService';
import { CalendarEvent } from '../types';
import { parseIcs, mergeEvents, MAX_ICS_BYTES } from '../services/icsParser';
import { uiSounds } from '../services/soundService';

declare var chrome: any;

interface CalendarWidgetProps {
  isDarkMode: boolean;
  focusMode?: boolean;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ isDarkMode, focusMode = false }) => {
  const [expanded, setExpanded] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [displayDate, setDisplayDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  const [events, setEvents] = useState<Record<string, CalendarEvent[]>>({});
  const [newEventTitle, setNewEventTitle] = useState('');
  
  const [showImport, setShowImport] = useState(false);
  const [importMessage, setImportMessage] = useState('');

  useEffect(() => {
    setExpanded(false);
    setShowImport(false);
  }, [focusMode]);

  useEffect(() => {
    const loadEvents = async () => {
        const savedEvents = await storage.get<Record<string, CalendarEvent[]>>(STORAGE_KEYS.CALENDAR_EVENTS);
        if (savedEvents) setEvents(savedEvents);
        
    };
    loadEvents();

    const handleStorageChange = (changes: any) => {
        if (changes[STORAGE_KEYS.CALENDAR_EVENTS]) setEvents(changes[STORAGE_KEYS.CALENDAR_EVENTS].newValue || {});
    };

    if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.onChanged.addListener(handleStorageChange);
        return () => chrome.storage.onChanged.removeListener(handleStorageChange);
    }
  }, []);

  const saveEvents = async (change: (fresh: Record<string, CalendarEvent[]>) => Record<string, CalendarEvent[]>) => {
      setEvents(await storage.update<Record<string, CalendarEvent[]>>(STORAGE_KEYS.CALENDAR_EVENTS, fresh => change(fresh || {})));
  };

  const getDateKey = (date: Date) => {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      const file = input.files?.[0];
      if (!file) return;
      input.value = '';
      if (file.size > MAX_ICS_BYTES) {
          setImportMessage('O arquivo passa de 1 MB. Exporte um período menor.');
          return;
      }
      try {
          const { events: parsed, repeated } = parseIcs(await file.text());
          if (!parsed.length) {
              setImportMessage('Nenhum evento encontrado no arquivo.');
              return;
          }
          let added = 0;
          await saveEvents(fresh => {
              const merged = mergeEvents(fresh, parsed);
              added = merged.added;
              return merged.events;
          });
          const note = repeated ? ` Eventos repetidos entram só na primeira data: ${repeated}.` : '';
          setImportMessage(added ? `Eventos importados: ${added}.${note}` : 'Esses eventos já estavam na agenda.');
          uiSounds.success();
      } catch {
          setImportMessage('Não foi possível ler o arquivo.');
          uiSounds.error();
      }
  };

  const handleAddEvent = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newEventTitle.trim()) return;
      uiSounds.click();

      const key = getDateKey(selectedDate);
      const newEvent: CalendarEvent = {
          id: Date.now().toString(),
          title: newEventTitle,
          date: key,
          completed: false
      };

      saveEvents(fresh => ({ ...fresh, [key]: [...(fresh[key] || []), newEvent] }));
      setNewEventTitle('');
  };

  const handleDeleteEvent = (eventId: string) => {
      uiSounds.click();
      const key = getDateKey(selectedDate);
      saveEvents(fresh => {
          const updatedEvents = { ...fresh, [key]: (fresh[key] || []).filter(ev => ev.id !== eventId) };
          if (updatedEvents[key].length === 0) delete updatedEvents[key];
          return updatedEvents;
      });
  };

  const toggleEventComplete = (eventId: string) => {
    uiSounds.click();
    const key = getDateKey(selectedDate);
    saveEvents(fresh => ({
        ...fresh,
        [key]: (fresh[key] || []).map(ev => (ev.id === eventId ? { ...ev, completed: !ev.completed } : ev))
    }));
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay(); 
    return { daysInMonth, firstDayOfMonth };
  };

  const { daysInMonth, firstDayOfMonth } = getDaysInMonth(displayDate);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDisplayDate(new Date(displayDate.getFullYear(), displayDate.getMonth() - 1, 1));
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDisplayDate(new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 1));
  };

  const handleDayClick = (e: React.MouseEvent, day: number) => {
    e.stopPropagation();
    uiSounds.click();
    const newDate = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
    setSelectedDate(newDate);
  };

  const textPrimary = isDarkMode ? 'text-white' : 'text-slate-800';
  const textSecondary = isDarkMode ? 'text-white/70' : 'text-slate-500';
  const btnHover = isDarkMode ? 'hover:bg-white/20 hover:border-white/30 border border-transparent' : 'hover:bg-black/10';
  const inputBg = isDarkMode 
    ? 'bg-black/40 text-white placeholder-white/60 border border-white/30 focus:border-white/50' 
    : 'bg-white text-slate-800 placeholder-slate-400 border border-black/10 focus:border-black/20';

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const weekDays = ["D", "S", "T", "Q", "Q", "S", "S"];

  const isToday = (day: number) => {
    return day === currentDate.getDate() && 
           displayDate.getMonth() === currentDate.getMonth() && 
           displayDate.getFullYear() === currentDate.getFullYear();
  };

  const isSelected = (day: number) => {
      return day === selectedDate.getDate() &&
             displayDate.getMonth() === selectedDate.getMonth() &&
             displayDate.getFullYear() === selectedDate.getFullYear();
  };

  const hasEvents = (day: number) => {
      const key = getDateKey(new Date(displayDate.getFullYear(), displayDate.getMonth(), day));
      return events[key] && events[key].length > 0;
  };

  const selectedKey = getDateKey(selectedDate);
  const currentEvents = events[selectedKey] || [];

  return (
    <div 
        className="flex flex-col items-start gap-2 animate-[fadeIn_1s_ease-out] pointer-events-auto"
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
    >
        <GlassCard 
            isDarkMode={isDarkMode}
            interactive
            className={`
                !p-0 cursor-pointer flex flex-col justify-start rounded-[24px]
                ${expanded ? 'w-[340px] h-auto' : 'w-[200px] h-[64px]'}
            `}
        >
            <div 
                className={`flex items-center justify-between px-5 w-full transition-all duration-300 ${expanded ? 'py-5' : 'h-[64px]'}`}
                onClick={() => setExpanded(!expanded)}
            >
                <div className="flex items-center gap-4">
                    <div className={`flex-shrink-0 ${isDarkMode ? 'text-white' : 'text-slate-700'}`}>
                         <span className="material-symbols-outlined !text-[24px]">calendar_month</span>
                    </div>

                    <div className="flex flex-col justify-center">
                        <div className="flex items-center gap-2">
                            <span className={`text-lg font-light leading-none ${textPrimary}`}>
                                {currentDate.getDate()} <span className="text-sm uppercase font-bold opacity-60">{monthNames[currentDate.getMonth()].substring(0, 3)}</span>
                            </span>
                        </div>
                        {expanded && (
                             <div className={`overflow-hidden transition-all duration-500 ${expanded ? 'max-h-10 opacity-100' : 'max-h-0 opacity-0'}`}>
                                <span className={`text-[10px] mt-1 whitespace-nowrap block ${textSecondary}`}>
                                    {new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(currentDate)}
                                </span>
                             </div>
                        )}
                         {!expanded && (
                             <span className={`text-[10px] mt-1 whitespace-nowrap block ${textSecondary}`}>
                                 Agenda
                             </span>
                         )}
                    </div>
                </div>

                <div className={`ml-auto transition-transform duration-500 ${expanded ? 'rotate-180' : 'rotate-0'} ${textSecondary}`}>
                     <span className="material-symbols-outlined !text-[20px]">expand_more</span>
                </div>
            </div>

            <div className={`
                transition-all duration-[500ms] ease-[cubic-bezier(0.25,0.8,0.25,1)] overflow-hidden border-t
                ${isDarkMode ? 'border-white/20' : 'border-black/10'}
                ${expanded ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0 border-t-0'}
            `}>
                <div className="p-5 animate-[fadeIn_0.3s_ease-out_0.1s_both] cursor-default" onClick={(e) => e.stopPropagation()}>
                    
                    <div className="flex items-center justify-between mb-5">
                        <button aria-label="Mês anterior" onClick={handlePrevMonth} className={`p-1.5 rounded-full transition-colors ${btnHover} ${textSecondary} flex items-center`}>
                             <span className="material-symbols-outlined !text-[20px]">chevron_left</span>
                        </button>
                        <span className={`text-sm font-bold uppercase tracking-wider ${textPrimary}`}>
                            {monthNames[displayDate.getMonth()]} {displayDate.getFullYear()}
                        </span>
                        <button aria-label="Próximo mês" onClick={handleNextMonth} className={`p-1.5 rounded-full transition-colors ${btnHover} ${textSecondary} flex items-center`}>
                             <span className="material-symbols-outlined !text-[20px]">chevron_right</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 text-center mb-5">
                        {weekDays.map((day, i) => (
                            <div key={i} className={`text-[9px] font-bold opacity-50 mb-2 ${textPrimary}`}>{day}</div>
                        ))}
                        {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                            const day = i + 1;
                            const today = isToday(day);
                            const selected = isSelected(day);
                            const eventDot = hasEvents(day);
                            return (
                                <div 
                                    key={day}
                                    onClick={(e) => handleDayClick(e, day)}
                                    className={`
                                        relative w-9 h-9 flex items-center justify-center rounded-full text-xs mx-auto cursor-pointer
                                        transition-all duration-300 group
                                        ${today ? 'bg-blue-600 text-white font-bold shadow-md' : selected ? (isDarkMode ? 'bg-white text-black font-bold' : 'bg-slate-800 text-white font-bold') : `${textPrimary} hover:bg-white/20 hover:font-bold`}
                                    `}
                                >
                                    {day}
                                    {eventDot && <div className={`absolute bottom-1.5 w-1 h-1 rounded-full ${today || selected ? 'bg-white' : 'bg-blue-500'}`}></div>}
                                </div>
                            );
                        })}
                    </div>
                    
                    <div className={`pt-4 border-t ${isDarkMode ? 'border-white/20' : 'border-black/10'}`}>
                        <div className="flex justify-between items-center mb-3">
                            <h3 className={`text-[10px] font-bold uppercase tracking-widest ${textSecondary}`}>
                               {selectedDate.getDate()} de {monthNames[selectedDate.getMonth()]}
                            </h3>
                            <button 
                                onClick={() => setShowImport(!showImport)}
                                className={`text-[11px] uppercase font-bold text-blue-400 hover:underline min-h-[32px] focus-visible:outline focus-visible:outline-2`}
                            >
                                {showImport ? 'Fechar' : 'Importar .ics'}
                            </button>
                        </div>

                        {showImport && (
                            <div className={`mb-4 flex flex-col gap-2 text-[11px] ${textSecondary}`}>
                                <input
                                    type="file"
                                    accept=".ics,text/calendar"
                                    aria-label="Arquivo de calendário .ics"
                                    onChange={handleImportFile}
                                    className={`w-full min-h-[32px] rounded-lg text-[11px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 ${textPrimary}`}
                                />
                                <p>Google Agenda: Configurações, Importar e exportar, Exportar, e abra o .zip. Outlook: salve o calendário como .ics. Apple: Arquivo, Exportar.</p>
                                <p role="status">{importMessage}</p>
                            </div>
                        )}

                        <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto scrollbar-thin scrollbar-thumb-white/30 pr-1 mb-3">
                            {currentEvents.length === 0 ? (
                                <p className={`text-[11px] italic opacity-50 ${textPrimary}`}>
                                    Sem eventos.
                                </p>
                            ) : (
                                currentEvents.map(ev => (
                                    <div key={ev.id} className={`group flex items-center gap-2 p-2 rounded-lg transition-colors border border-transparent ${isDarkMode ? 'hover:bg-white/10 hover:border-white/20' : 'hover:bg-black/5 hover:border-black/5'}`}>
                                        <button 
                                            aria-label="Concluir evento"
                                            onClick={() => toggleEventComplete(ev.id)}
                                            className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${ev.completed ? 'bg-blue-500 border-blue-500' : `border-current opacity-50 hover:opacity-100`}`}
                                        >
                                             {ev.completed && <span className="material-symbols-outlined !text-[12px] text-white">check</span>}
                                        </button>
                                        <span className={`text-sm flex-1 truncate ${ev.completed ? 'line-through opacity-50' : ''} ${textPrimary}`}>
                                            {ev.time ? `${ev.time} ` : ''}{ev.title}
                                        </span>
                                        <button aria-label="Excluir evento" onClick={() => handleDeleteEvent(ev.id)} className={`opacity-0 focus-visible:opacity-100 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'text-red-400' : 'text-red-500'}`}>
                                             <span className="material-symbols-outlined !text-[16px]">delete</span>
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        {!showImport && (
                            <form onSubmit={handleAddEvent} className="flex gap-2">
                                <input 
                                    type="text"
                                    value={newEventTitle}
                                    onChange={(e) => setNewEventTitle(e.target.value)}
                                    placeholder="Novo evento..."
                                    className={`flex-1 px-3 py-2 rounded-lg text-xs outline-none transition-colors ${inputBg}`}
                                />
                                <button type="submit" aria-label="Adicionar evento" disabled={!newEventTitle.trim()} className={`px-3 rounded-lg transition-colors disabled:opacity-30 flex items-center justify-center ${isDarkMode ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}>
                                     <span className="material-symbols-outlined !text-[16px]">add</span>
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </GlassCard>
    </div>
  );
};
