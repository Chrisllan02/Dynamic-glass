import React from 'react';
import { BackIcon } from './icons';

export const formatClock = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = String(safe % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
};

export const Private: React.FC<{ text: string; className?: string; as?: 'span' | 'p' }> = ({ text, className = '', as: Tag = 'span' }) => (
  <Tag className={`dg-private ${className}`} data-text={text} />
);

export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }> = ({ label, className = '', children, ...props }) => (
  <button type="button" aria-label={label} title={label} className={`dg-touch flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white ${className}`} {...props}>
    {children}
  </button>
);

export const ViewHeader: React.FC<{ title: string; onBack: () => void; children?: React.ReactNode }> = ({ title, onBack, children }) => (
  <div className="mb-3 flex items-center gap-3">
    <IconButton label="Voltar ao menu" onClick={onBack} data-autofocus>
      <BackIcon size={16} />
    </IconButton>
    <h2 className="flex-1 text-[13px] font-semibold text-white">{title}</h2>
    {children}
  </div>
);

export const Bars: React.FC = () => (
  <span aria-hidden="true" className="flex h-3 shrink-0 items-end gap-[2px]">
    {[0, 0.3, 0.15, 0.45].map(delay => (
      <span key={delay} className="dg-bar h-3 w-[2px] rounded-full bg-cyan-300" style={{ animationDelay: `${delay}s` }} />
    ))}
  </span>
);
