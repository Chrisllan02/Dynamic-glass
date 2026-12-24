
import React, { useState } from 'react';
import { QuickLink } from '../types';
import { GlassCard } from './GlassCard';

interface QuickLinksProps {
  isDarkMode?: boolean;
  links: QuickLink[];
}

const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

const hostColor = (url: string) => {
  let host = url;
  try { host = new URL(url).hostname; } catch { host = url; }
  let h = 0;
  for (let i = 0; i < host.length; i++) h = (h * 31 + host.charCodeAt(i)) % 360;
  return `hsl(${h} 60% 32%)`;
};

export const QuickLinks: React.FC<QuickLinksProps> = ({ isDarkMode = true, links }) => {
  const safeLinks = links.filter(l => isWebUrl(l.url));
  if (safeLinks.length === 0) return null;

  const getInitial = (name: string) => name ? name.charAt(0).toUpperCase() : '?';

  const renderIcon = (link: QuickLink) => {
    if (link.icon) {
        if (React.isValidElement(link.icon)) return link.icon;
        if (typeof link.icon === 'string') {
            const trimmedIcon = link.icon.trim();
            
            if (trimmedIcon.startsWith('M') || trimmedIcon.startsWith('m')) {
                return (
                    <svg aria-hidden="true" className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d={trimmedIcon} />
                    </svg>
                );
            }
            if (trimmedIcon.startsWith('data:image/')) {
                return (
                    <img src={trimmedIcon} alt={link.name} className="w-6 h-6 object-contain" loading="lazy" />
                );
            }
            return (
                <span aria-hidden="true" className="material-symbols-outlined !text-[22px]">{trimmedIcon}</span>
            );
        }
    }

    return (
        <span aria-hidden="true" className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: hostColor(link.url) }}>
            {getInitial(link.name)}
        </span>
    );
  };

  return (
    <div className="flex justify-center w-full pb-2 mt-6 animate-[fadeIn_1s_ease-out]">
        <div className="relative group/dock">
            <GlassCard 
                isDarkMode={isDarkMode}
                className="!rounded-full !overflow-visible mx-auto shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)] backdrop-blur-[40px] border-white/20"
            >
                <div className="flex flex-row items-center justify-center gap-4 px-5 py-3">
                    {safeLinks.map((link) => (
                        <a
                        key={link.id}
                        href={link.url}
                        target="_self"
                        rel="noreferrer"
                        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-2xl group relative flex flex-col items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] hover:-translate-y-2 hover:scale-110"
                        title={link.name}
                        aria-label={link.name}
                        >
                            <div className={`
                                w-11 h-11 rounded-2xl flex items-center justify-center
                                transition-all duration-500 border
                                ${isDarkMode 
                                    ? 'bg-white/10 border-white/20 group-hover:bg-white/25 group-hover:border-white/50 text-white shadow-lg' 
                                    : 'bg-white/80 border-black/5 group-hover:bg-white group-hover:border-black/10 text-slate-700 shadow-md'
                                }
                            `}>
                                {renderIcon(link)}
                            </div>
                            
                            <div className="absolute -top-10 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-all duration-300 transform translate-y-4 group-hover:translate-y-0 group-focus-visible:translate-y-0 pointer-events-none z-50">
                                <span className={`text-[11px] font-bold whitespace-nowrap px-3 py-1.5 rounded-xl backdrop-blur-md shadow-2xl ${isDarkMode ? 'bg-black/90 text-white border border-white/20' : 'bg-white/95 text-slate-900 border border-black/10'}`}>
                                    {link.name}
                                </span>
                            </div>

                            <div className="absolute -bottom-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-0 group-hover:scale-100">
                                <div className={`w-1.5 h-1.5 rounded-full ${isDarkMode ? 'bg-blue-400 shadow-[0_0_8px_#60a5fa]' : 'bg-blue-600'}`}></div>
                            </div>
                        </a>
                    ))}
                </div>
            </GlassCard>
        </div>
    </div>
  );
};
