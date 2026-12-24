
import React, { useEffect, useState } from 'react';

interface BreathingCardProps {
  isDarkMode: boolean;
}

export const BreathingCard: React.FC<BreathingCardProps> = ({ isDarkMode }) => {
  const [phase, setPhase] = useState<'Inspire' | 'Segure' | 'Expire'>('Inspire');

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const cycle = () => {
      setPhase('Inspire');
      timers = [
        setTimeout(() => setPhase('Segure'), 4000),
        setTimeout(() => setPhase('Expire'), 6000),
        setTimeout(cycle, 10000)
      ];
    };

    cycle();
    return () => timers.forEach(clearTimeout);
  }, []);

  const textColor = isDarkMode ? "text-white/90" : "text-slate-700";
  const circleColor = isDarkMode ? "bg-blue-400/20 border-blue-400/50" : "bg-blue-500/20 border-blue-500/50";

  return (
    <div className="flex items-center justify-center h-full w-full gap-4 animate-[fadeIn_0.5s]">
       <div className="relative flex items-center justify-center w-14 h-14 flex-shrink-0">
          <div className={`
            absolute inset-0 rounded-full border-2 transition-all motion-reduce:transition-none duration-[4000ms] ease-in-out
            ${circleColor}
            ${phase === 'Inspire' ? 'scale-150 opacity-100' : phase === 'Segure' ? 'scale-150 opacity-80' : 'scale-75 opacity-50'}
          `}></div>
          <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-white' : 'bg-slate-800'}`}></div>
       </div>

       <div className="flex flex-col items-start min-w-[80px]">
          <span className={`text-[11px] font-bold uppercase tracking-widest opacity-80 ${textColor}`}>
            Respire
          </span>
          <span className={`text-xl font-medium transition-all duration-500 ${textColor}`}>
             {phase}
          </span>
       </div>
    </div>
  );
};
