import React, { useEffect, useRef, useState } from 'react';
import { evaluateExpression } from '../../src/lib/evaluateExpression';
import { uiSounds } from '../../services/soundService';

const OPERATORS = ['+', '-', '*', '/'];
const GRAY = 'bg-gray-400 text-black font-bold';
const DARK = 'bg-[#333] text-white';
const ORANGE = 'bg-orange-500 text-black font-bold';

const KEYS = [
  ['AC', GRAY, 'Limpar tudo'], ['DEL', GRAY, 'Apagar'], ['%', GRAY, 'Porcentagem'], ['/', ORANGE, 'Dividir'],
  ['7', DARK], ['8', DARK], ['9', DARK], ['*', ORANGE, 'Multiplicar'],
  ['4', DARK], ['5', DARK], ['6', DARK], ['-', ORANGE, 'Subtrair'],
  ['1', DARK], ['2', DARK], ['3', DARK], ['+', ORANGE, 'Somar'],
  ['0', `${DARK} col-span-2`], ['.', DARK, 'Ponto decimal'], ['=', ORANGE, 'Igual']
];

export const CalculatorScreen: React.FC = () => {
  const [calc, setCalc] = useState({ display: '0', history: '' });
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => { rootRef.current?.focus({ preventScroll: true }); }, []);

  const press = (key: string) => {
    uiSounds.click();
    setCalc(({ display, history }) => {
      const current = display === 'Erro' ? '0' : display;
      if (key === 'AC') return { display: '0', history: '' };
      if (key === 'DEL') return { display: current.length > 1 ? current.slice(0, -1) : '0', history };
      if (key === '=') {
        try {
          return { display: String(evaluateExpression(current)), history: `${current} =` };
        } catch {
          return { display: 'Erro', history };
        }
      }
      const isOp = OPERATORS.includes(key);
      if (isOp && OPERATORS.includes(current.slice(-1))) return { display: current.slice(0, -1) + key, history };
      if (current === '0' && !isOp && key !== '.' && key !== '%') return { display: key, history };
      return { display: current + key, history };
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'BUTTON') return;
    const key = e.key === 'Enter' ? '=' : e.key === 'Backspace' ? 'DEL' : e.key === ',' ? '.' : e.key;
    if (/^[0-9.%+\-*/=]$/.test(key) || key === 'DEL') {
      e.preventDefault();
      press(key);
    }
  };

  return (
    <div ref={rootRef} tabIndex={-1} onKeyDown={handleKeyDown} className="w-full h-full p-5 bg-[#1c1c1e] flex flex-col justify-between outline-none">
      <div className="flex flex-col items-end justify-end mt-10 mb-4 px-2" aria-live="polite">
        <span className="text-white/70 text-sm font-medium tracking-wider h-6 truncate max-w-full">{calc.history}</span>
        <span className="text-5xl font-light text-white tracking-tight truncate w-full text-right">{calc.display}</span>
      </div>
      <div className="grid grid-cols-4 gap-3 flex-1">
        {KEYS.map(([label, style, name]) => (
          <button
            key={label}
            onClick={() => press(label)}
            aria-label={name}
            className={`${style} rounded-full flex items-center justify-center text-xl transition-transform motion-reduce:transition-none active:scale-95 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white`}
          >
            {label === 'DEL' ? <span className="material-symbols-outlined !text-[20px]" aria-hidden="true">backspace</span> : label}
          </button>
        ))}
      </div>
    </div>
  );
};
