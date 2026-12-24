import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '../island.css?inline';

export const PrivateFrame: React.FC<{ title: string; height: number; className?: string; children: React.ReactNode }> = ({ title, height, className = '', children }) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);

  const fill = useCallback(() => {
    const doc = ref.current?.contentDocument;
    const view = doc?.defaultView;
    if (!doc?.body || !view) return;
    const css = `${styles}\nhtml,body{margin:0;background:transparent;overflow:hidden}`;
    try {
      const sheet = new view.CSSStyleSheet();
      sheet.replaceSync(css);
      doc.adoptedStyleSheets = [sheet];
    } catch {
      const style = doc.createElement('style');
      style.textContent = css;
      doc.head.replaceChildren(style);
    }
    doc.documentElement.lang = 'pt-BR';
    setBody(doc.body);
  }, []);

  useLayoutEffect(fill, [fill]);

  return (
    <>
      <iframe ref={ref} title={title} onLoad={fill} className={`block border-0 bg-transparent ${className}`} style={{ height, colorScheme: 'normal' }} />
      {body && createPortal(children, body)}
    </>
  );
};
