import { createRoot, type Root } from 'react-dom/client';
import { Island } from './components/Island';
import styles from './island.css?inline';
import type { TabMessage } from './lib/contract';
import { perform, startMediaReporter } from './lib/media';
import { send, subscribeIsland } from './lib/store';

const TAG = 'dynamic-glass-island';
const HOST_STYLE = [
  'all: initial',
  'position: fixed',
  'top: 0',
  'left: 0',
  'width: 0',
  'height: 0',
  'z-index: 2147483647',
  'display: block',
]
  .map((rule) => `${rule} !important;`)
  .join(' ');
const ISOLATED = [
  'keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'copy', 'cut', 'compositionstart',
  'compositionend', 'click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu',
  'touchstart', 'touchend', 'wheel', 'focusin', 'focusout',
];
const MAX_REATTACH = 5;

function run(): void {
  let host: HTMLElement | null = null;
  let root: Root | null = null;
  let guard: MutationObserver | null = null;
  let stopReporter: (() => void) | null = null;
  let unsubscribe: (() => void) | null = null;
  let reattached = 0;
  let dead = false;

  const alive = (): boolean => {
    try {
      return Boolean(chrome.runtime?.id);
    } catch {
      return false;
    }
  };

  const syncFullscreen = () => {
    host?.style.setProperty('display', document.fullscreenElement ? 'none' : 'block', 'important');
  };

  const unmount = () => {
    guard?.disconnect();
    guard = null;
    root?.unmount();
    root = null;
    host?.remove();
    host = null;
  };

  const mount = () => {
    if (host) return;
    document.querySelectorAll(TAG).forEach((stale) => stale.remove());
    const element = document.createElement(TAG);
    element.style.cssText = HOST_STYLE;
    const shadow = element.attachShadow({ mode: 'closed' });
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(styles);
      shadow.adoptedStyleSheets = [sheet];
    } catch {
      const style = document.createElement('style');
      style.textContent = styles;
      shadow.appendChild(style);
    }
    const container = document.createElement('div');
    shadow.appendChild(container);
    ISOLATED.forEach((name) =>
      shadow.addEventListener(
        name,
        (event) => {
          event.stopPropagation();
          if (name === 'pointerdown' && !alive()) setTimeout(teardown, 0);
        },
        { passive: name === 'wheel' },
      ),
    );
    host = element;
    document.documentElement.appendChild(element);
    syncFullscreen();
    root = createRoot(container);
    root.render(<Island host={location.hostname} />);
    guard = new MutationObserver(() => {
      if (!alive()) return teardown();
      if (!host || host.isConnected || reattached >= MAX_REATTACH) return;
      reattached += 1;
      document.documentElement.appendChild(host);
    });
    guard.observe(document.documentElement, { childList: true });
  };

  const stopMedia = () => {
    stopReporter?.();
    stopReporter = null;
  };

  const onMessage = (
    message: TabMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void,
  ) => {
    if (sender.id !== chrome.runtime.id) return false;
    if (message?.type === 'site/host') sendResponse({ host: location.hostname });
    else if (message?.type === 'media/perform') {
      perform(message.action, message.value);
      sendResponse({ ok: true });
    }
    return false;
  };

  const onVisibility = () => {
    if (!alive()) teardown();
  };

  function teardown(): void {
    if (dead) return;
    dead = true;
    stopMedia();
    unmount();
    unsubscribe?.();
    document.removeEventListener('fullscreenchange', syncFullscreen);
    document.removeEventListener('visibilitychange', onVisibility);
    try {
      chrome.runtime.onMessage.removeListener(onMessage);
    } catch {
      return;
    }
  }

  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('visibilitychange', onVisibility);
  chrome.runtime.onMessage.addListener(onMessage);
  unsubscribe = subscribeIsland(({ ready, settings }) => {
    if (dead || !ready) return;
    if (!alive()) return teardown();
    if (settings.enabled && !settings.hiddenSites.includes(location.hostname)) mount();
    else unmount();
    if (settings.enabled && settings.activities.music) {
      stopReporter ??= startMediaReporter((message) =>
        void send(message).then(({ ok }) => {
          if (!ok && !alive()) teardown();
        }),
      );
    } else stopMedia();
  });
}

if (window.top === window && document.documentElement instanceof HTMLHtmlElement) run();
