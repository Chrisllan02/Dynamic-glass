import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { send, subscribeIsland, type IslandSnapshot } from './lib/store';
import type { ActivityId, IslandMessage, IslandPosition } from './lib/contract';
import './popup.css';

const POSITIONS: { id: IslandPosition; label: string }[] = [
  { id: 'left', label: 'Esquerda' },
  { id: 'center', label: 'Centro' },
  { id: 'right', label: 'Direita' },
];

const ACTIVITIES: { id: ActivityId; label: string }[] = [
  { id: 'music', label: 'Música' },
  { id: 'focus', label: 'Foco' },
  { id: 'agenda', label: 'Agenda' },
];

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const Switch: React.FC<SwitchProps> = ({ label, checked, onChange }) => (
  <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)}>
    <span className="switch-label">{label}</span>
    <span className="switch-track" aria-hidden="true">
      <span className="switch-thumb" />
    </span>
  </button>
);

type Site = { status: 'loading' } | { status: 'ok'; host: string } | { status: 'unavailable' };

const useSite = (): Site => {
  const [site, setSite] = useState<Site>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id === undefined) throw new Error('unavailable');
        const reply: unknown = await chrome.tabs.sendMessage(tab.id, { type: 'site/host' });
        const host = (reply as { host?: unknown } | null | undefined)?.host;
        if (typeof host !== 'string' || !host) throw new Error('unavailable');
        if (alive) setSite({ status: 'ok', host });
      } catch {
        if (alive) setSite({ status: 'unavailable' });
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);
  return site;
};

const Popup: React.FC = () => {
  const [snapshot, setSnapshot] = useState<IslandSnapshot | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState('');
  const site = useSite();

  useEffect(() => subscribeIsland(setSnapshot), []);

  const dispatch = async (message: IslandMessage) => {
    const { ok } = await send(message);
    setNotice(ok ? '' : 'Não foi possível salvar. Feche esta janela e abra de novo.');
    return ok;
  };

  const clearData = async () => {
    setConfirming(false);
    if (await dispatch({ type: 'data/clear' })) setNotice('Dados apagados');
  };

  const header = (
    <header className="header">
      <span className="logo" aria-hidden="true" />
      <h1>Dynamic Glass Ilha</h1>
      <span className="version">v{chrome.runtime.getManifest().version}</span>
    </header>
  );

  if (!snapshot?.ready) {
    return (
      <main className="popup">
        {header}
        <p className="muted" role="status">Carregando</p>
      </main>
    );
  }

  const { settings } = snapshot;

  return (
    <main className="popup">
      {header}

      <section className="card" aria-label="Exibição">
        <Switch label="Ilha ligada" checked={settings.enabled} onChange={(enabled) => void dispatch({ type: 'settings/patch', patch: { enabled } })} />
        {site.status === 'ok' && (
          <Switch
            label={`Mostrar em ${site.host}`}
            checked={!settings.hiddenSites.includes(site.host)}
            onChange={(show) => void dispatch({ type: show ? 'site/show' : 'site/hide', host: site.host })}
          />
        )}
        {site.status === 'unavailable' && (
          <p className="muted">Esta página não aceita extensões. Abra um site comum ou recarregue a aba.</p>
        )}
        {settings.hiddenSites.length > 0 && (
          <details className="hidden-sites">
            <summary>Sites ocultos ({settings.hiddenSites.length})</summary>
            <ul>
              {settings.hiddenSites.map((host) => (
                <li key={host}>
                  <span className="host">{host}</span>
                  <button type="button" className="button" aria-label={`Mostrar de novo em ${host}`} onClick={() => void dispatch({ type: 'site/show', host })}>
                    Mostrar de novo
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <fieldset className="card">
        <legend className="sr-only">Posição da ilha</legend>
        <p className="card-title" aria-hidden="true">Posição</p>
        <div className="segmented">
          {POSITIONS.map(({ id, label }) => (
            <label key={id}>
              <input type="radio" name="position" value={id} checked={settings.position === id} onChange={() => void dispatch({ type: 'settings/patch', patch: { position: id } })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="card" aria-labelledby="activities-title">
        <h2 id="activities-title" className="card-title">O que aparece</h2>
        {ACTIVITIES.map(({ id, label }) => (
          <Switch
            key={id}
            label={label}
            checked={settings.activities[id]}
            onChange={(value) => void dispatch({ type: 'settings/patch', patch: { activities: { ...settings.activities, [id]: value } } })}
          />
        ))}
        <Switch label="Som ao terminar o foco" checked={settings.sounds} onChange={(sounds) => void dispatch({ type: 'settings/patch', patch: { sounds } })} />
      </section>

      <footer className="footer">
        {confirming ? (
          <div className="confirm" role="group" aria-label="Confirmar exclusão">
            <p>Apagar agenda, timer, preferências e sites ocultos?</p>
            <div className="confirm-actions">
              <button type="button" className="button" autoFocus onClick={() => setConfirming(false)}>Cancelar</button>
              <button type="button" className="button danger" onClick={() => void clearData()}>Apagar tudo</button>
            </div>
          </div>
        ) : (
          <div className="footer-row">
            <button type="button" className="button" onClick={() => { setNotice(''); setConfirming(true); }}>Apagar meus dados</button>
            <a href="privacy.html" target="_blank" rel="noreferrer">Privacidade</a>
          </div>
        )}
        <p className="notice" role="status">{notice}</p>
      </footer>
    </main>
  );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Popup />);
