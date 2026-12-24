import React, { lazy, Suspense } from 'react';
import { ThemeId, AnimationStyle } from '../types';
import type { LiquidVariant } from './LiquidGradient';

const LiquidGradient = lazy(() => import('./LiquidGradient'));
const Ballpit = lazy(() => import('./Ballpit'));
const UniverseTheme = lazy(() => import('./UniverseTheme'));
const FloatingLines = lazy(() => import('./FloatingLines'));
const Aurora = lazy(() => import('./Aurora'));
const GridScan = lazy(() => import('./GridScan'));

const LIQUID_THEMES: Partial<Record<ThemeId, { variant: LiquidVariant; fallback: string }>> = {
  default: { variant: 'magma', fallback: 'radial-gradient(120% 80% at 50% 115%, #f55702 0%, #7c2d12 35%, #000 75%)' },
  nordic: { variant: 'arctic', fallback: 'linear-gradient(180deg, #020617 0%, #0b3a63 55%, #0f4a2c 70%, #020b18 100%)' },
  fresh: { variant: 'candy', fallback: 'linear-gradient(135deg, #6d5a80 0%, #3b2f4d 45%, #7a557d 70%, #3f6b54 100%)' },
  waves: { variant: 'ocean', fallback: 'linear-gradient(180deg, #06102a 0%, #1e3a8a 50%, #0a6a96 75%, #061438 100%)' },
  minimal: { variant: 'glass', fallback: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 2px, transparent 2px 56px), linear-gradient(135deg, #475569 0%, #1e293b 50%, #334155 100%)' },
};

const WAVES: ('top' | 'middle' | 'bottom')[] = ['top', 'middle', 'bottom'];
const LINE_COUNT = [10, 15, 20];
const LINE_DISTANCE = [8, 6, 4];
const LINE_GRADIENT = ['#4338ca', '#3b82f6', '#ec4899', '#8b5cf6'];

const Placeholder: React.FC<{ background: string }> = ({ background }) => (
  <div className="w-full h-full absolute inset-0" style={{ background }} aria-hidden="true" />
);

const CenterVeil: React.FC = () => (
  <div
    className="absolute inset-0 pointer-events-none"
    style={{ background: 'radial-gradient(ellipse 48% 44% at 50% 45%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0) 100%)' }}
    aria-hidden="true"
  />
);

const THEME_DATA: Record<ThemeId | 'mix', { bg: string, colors: string[], blend: string }> = {
  default: { bg: '#f55702', colors: [], blend: 'normal' },
  nordic: { bg: '#1e90ff', colors: [], blend: 'normal' },
  minimal: { bg: '#05050a', colors: [], blend: 'normal' },
  chroma: { bg: '#0a0a12', colors: [], blend: 'normal' }, 
  waves: { bg: '#00adef', colors: [], blend: 'normal' },
  fresh: { bg: '#100c18', colors: [], blend: 'normal' }, 
  retro: { bg: '#050505', colors: [], blend: 'normal' },
  holo: { bg: '#000000', colors: [], blend: 'normal' },
  book: { bg: '#000000', colors: [], blend: 'normal' }, 
  liquid: { bg: '#000000', colors: ['#4338ca', '#3b82f6', '#ec4899', '#8b5cf6'], blend: 'hard-light' },
  mix: { bg: '#000', colors: [], blend: 'screen' },
  weather: { bg: '#000', colors: [], blend: 'screen' }
};

const AnimatedBackgroundBase: React.FC<{
  theme: ThemeId;
  isDarkMode: boolean;
  animationOverride: AnimationStyle;
}> = ({ theme, isDarkMode }) => {
  const liquid = LIQUID_THEMES[theme];
  if (liquid) {
    return (
      <Suspense fallback={<Placeholder background={liquid.fallback} />}>
        <LiquidGradient key={liquid.variant} variant={liquid.variant} fallback={liquid.fallback} />
      </Suspense>
    );
  }
  if (theme === 'retro') {
    return (
      <Suspense fallback={<Placeholder background={isDarkMode ? '#050505' : '#f3f4f6'} />}>
        <Ballpit isDarkMode={isDarkMode} />
        {isDarkMode && <CenterVeil />}
      </Suspense>
    );
  }
  if (theme === 'book') {
    return (
      <Suspense fallback={<Placeholder background="#000" />}>
        <UniverseTheme isDarkMode={isDarkMode} />
      </Suspense>
    );
  }
  if (theme === 'holo') {
    return (
      <div className="w-full h-full relative" style={{ background: isDarkMode ? '#000' : '#e0e7ff' }}>
        <Suspense fallback={null}>
        <Aurora
          colorStops={isDarkMode ? ["#3A29FF", "#FF94B4", "#FF3232"] : ["#00d8ff", "#00ff94", "#0066ff"]}
          blend={0.5}
          amplitude={1.0}
          speed={1.5}
        />
        </Suspense>
        {isDarkMode && <CenterVeil />}
        <div style={{
            position: 'absolute', 
            bottom: '10px', 
            right: '15px', 
            fontSize: '11px', 
            fontFamily: 'monospace',
            color: isDarkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)',
            pointerEvents: 'none',
            textAlign: 'right',
            zIndex: 20
        }}>
            Created with <span style={{color: 'red'}}>♥</span> by <a href="https://reactbits.dev/backgrounds/aurora#:~:text=by-,davidhdev" target="_blank" rel="noreferrer" style={{pointerEvents: 'auto', color: 'inherit', textDecoration: 'underline', fontWeight: 'bold'}}>davidhdev</a>
        </div>
      </div>
    );
  }
  if (theme === 'liquid') {
    return (
      <div className="w-full h-full relative" style={{ background: isDarkMode ? '#000' : '#fff' }}>
        <Suspense fallback={null}>
        <FloatingLines
            enabledWaves={WAVES}
            lineCount={LINE_COUNT}
            lineDistance={LINE_DISTANCE}
            bendRadius={5.0}
            bendStrength={-0.5}
            interactive={true}
            parallax={true}
            animationSpeed={2.0}
            linesGradient={LINE_GRADIENT}
            mixBlendMode={isDarkMode ? 'screen' : 'multiply'}
        />
        </Suspense>
        {isDarkMode && <CenterVeil />}
      </div>
    );
  }

  if (theme === 'chroma') {
    return (
      <div style={{ width: '100%', height: '100%', position: 'relative', background: '#0a0a12' }}>
        <Suspense fallback={<Placeholder background="#0a0a12" />}>
        <GridScan
          sensitivity={0.55}
          lineThickness={1}
          linesColor="#392e4e"
          gridScale={0.1}
          scanColor="#FF9FFC"
          scanOpacity={0.4}
          enablePost
          bloomIntensity={0.6}
          chromaticAberration={0.002}
          noiseIntensity={0.01}
        />
        </Suspense>
        <CenterVeil />
      </div>
    );
  }

  const themeConfig = THEME_DATA[theme] || THEME_DATA['default'];

  return (
    <div className="w-full h-full relative overflow-hidden transition-colors duration-1000" style={{ background: themeConfig.bg }}>
      {themeConfig.colors.length > 0 && (
        <>
           <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] rounded-full mix-blend-screen filter blur-[100px] opacity-60 motion-reduce:!animate-none animate-[pulse_8s_infinite] transform-gpu will-change-transform" style={{ backgroundColor: themeConfig.colors[0] }}></div>
           <div className="absolute top-[20%] right-[-20%] w-[60%] h-[60%] rounded-full mix-blend-screen filter blur-[100px] opacity-60 motion-reduce:!animate-none animate-[pulse_8s_infinite_2s] transform-gpu will-change-transform" style={{ backgroundColor: themeConfig.colors[1] || themeConfig.colors[0] }}></div>
           <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] rounded-full mix-blend-screen filter blur-[100px] opacity-60 motion-reduce:!animate-none animate-[pulse_8s_infinite_4s] transform-gpu will-change-transform" style={{ backgroundColor: themeConfig.colors[2] || themeConfig.colors[0] }}></div>
        </>
      )}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>
    </div>
  );
};

export const AnimatedBackground = React.memo(AnimatedBackgroundBase);
