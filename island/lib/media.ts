import type { IslandMessage, MediaAction, MediaReport } from './contract';

type Send = (message: IslandMessage) => unknown;

const EVENTS = ['play', 'pause', 'seeked', 'loadedmetadata', 'durationchange', 'ended', 'emptied', 'volumechange'];
const NEXT_BUTTONS = '.ytp-next-button, ytmusic-player-bar .next-button, [data-testid="control-button-skip-forward"]';
const PREV_BUTTONS = '.ytp-prev-button, ytmusic-player-bar .previous-button, [data-testid="control-button-skip-back"]';
const PLAY_BUTTONS = '[data-testid="control-button-playpause"], .playControls__play';
const RETRY_MS = 1500;
const CHECK_MS = 3000;
const ART_SIZE = 128;
const MAX_ARTWORK = 60000;

let active: HTMLMediaElement | null = null;
let dropActive: (() => void) | null = null;
let buttonToggled: (() => void) | null = null;

function isEligible(element: HTMLMediaElement): boolean {
  if (element.muted || element.volume <= 0) return false;
  const { duration } = element;
  return !Number.isFinite(duration) || duration >= 15;
}

const clickable = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);

function shadowOf(element: Element): ShadowRoot | null {
  if (element.shadowRoot) return element.shadowRoot;
  if (!(element instanceof HTMLElement)) return null;
  try {
    return chrome.dom?.openOrClosedShadowRoot(element) ?? null;
  } catch {
    return null;
  }
}

function findPlaying(root: Document | ShadowRoot): HTMLMediaElement | null {
  for (const element of root.querySelectorAll('*')) {
    if (element.localName === 'dynamic-glass-island') continue;
    if (element instanceof HTMLMediaElement && !element.paused && !element.ended && isEligible(element)) return element;
    const shadow = shadowOf(element);
    const found = shadow && findPlaying(shadow);
    if (found) return found;
  }
  return null;
}

export function perform(action: MediaAction, value?: number): void {
  const element = active;
  if (action === 'next') {
    clickable(NEXT_BUTTONS)?.click();
    return;
  }
  if (action === 'prev') {
    const button = clickable(PREV_BUTTONS);
    if (button) button.click();
    else if (element) element.currentTime = 0;
    return;
  }
  if (!element) {
    const button = action === 'toggle' ? clickable(PLAY_BUTTONS) : null;
    if (button) {
      button.click();
      buttonToggled?.();
    }
    return;
  }
  if (action === 'toggle') {
    if (!element.isConnected) {
      element.pause();
      dropActive?.();
    } else if (element.paused) void element.play().catch(() => undefined);
    else element.pause();
  } else if (value !== undefined && Number.isFinite(value)) {
    element.currentTime = Math.max(0, value);
  }
}

function artworkSource(): string | null {
  const list = navigator.mediaSession?.metadata?.artwork ?? [];
  const sized = [...list].map((art) => ({ src: art.src, size: parseInt(art.sizes ?? '', 10) || 0 }));
  sized.sort((a, b) => a.size - b.size);
  const fitting = sized.filter((art) => art.size <= 512);
  return (fitting[fitting.length - 1] ?? sized[0])?.src ?? null;
}

async function encodeArtwork(source: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(source, { credentials: 'omit', signal: controller.signal });
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    const canvas = new OffscreenCanvas(ART_SIZE, ART_SIZE);
    const context = canvas.getContext('2d');
    if (!context) return null;
    const side = Math.min(bitmap.width, bitmap.height);
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, ART_SIZE, ART_SIZE);
    bitmap.close();
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.7 });
    const data = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    return data && data.length < MAX_ARTWORK ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export interface MediaReporter {
  stop: () => void;
  resync: () => void;
  audible: (audible: boolean) => void;
}

export function startMediaReporter(send: Send): MediaReporter {
  const cache = new Map<string, string | null>();
  let delayed: ReturnType<typeof setTimeout> | undefined;
  let observer: MutationObserver | null = null;
  let stopped = false;
  let reported = false;
  let version = 0;
  let session: { playing: boolean; last: MediaReport | null } | null = null;
  let audibleNow = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let check: ReturnType<typeof setInterval> | undefined;

  const onDetached = (event: Event) => {
    const element = event.target;
    if (!(element instanceof HTMLMediaElement)) return;
    if (!element.isConnected || element.getRootNode() instanceof ShadowRoot) onMedia(event);
  };

  const release = () => {
    const element = active;
    if (element) EVENTS.forEach((name) => element.removeEventListener(name, onDetached));
    active = null;
  };

  const endSession = () => {
    clearInterval(check);
    clearTimeout(retry);
    session = null;
  };

  const adopt = (element: HTMLMediaElement) => {
    release();
    endSession();
    active = element;
    EVENTS.forEach((name) => element.addEventListener(name, onDetached));
  };

  const forget = () => {
    release();
    endSession();
    version += 1;
    observer?.disconnect();
    observer = null;
    if (reported) send({ type: 'media/clear' });
    reported = false;
  };

  const cover = async (): Promise<string | null> => {
    const source = artworkSource();
    if (!source) return null;
    if (!cache.has(source)) {
      const encoded = await encodeArtwork(source);
      if (cache.size >= 20) cache.clear();
      cache.set(source, encoded);
    }
    return cache.get(source) ?? null;
  };

  const names = () => {
    const metadata = navigator.mediaSession?.metadata;
    return {
      title: (metadata?.title || document.title).slice(0, 200),
      artist: (metadata?.artist || location.hostname.replace(/^www\./, '')).slice(0, 200),
    };
  };

  const sessionReport = async (force = false) => {
    if (stopped || !session) return;
    const current = ++version;
    const artwork = await cover();
    if (stopped || current !== version || !session) return;
    const { last, playing } = session;
    const titled = Boolean(navigator.mediaSession?.metadata?.title);
    if (!titled && !last) return;
    const media: MediaReport = {
      ...(titled || !last ? { ...names(), artwork } : last),
      isPlaying: playing,
      currentTime: 0,
      duration: null,
      canSkip: clickable(NEXT_BUTTONS) !== null,
      canControl: clickable(PLAY_BUTTONS) !== null,
    };
    if (!force && JSON.stringify(media) === JSON.stringify(last)) return;
    session.last = media;
    reported = true;
    send({ type: 'media/report', media });
  };

  const begin = () => {
    if (stopped || session || !audibleNow || (active && !active.paused)) return;
    if (!navigator.mediaSession?.metadata?.title) return;
    release();
    session = { playing: true, last: null };
    watchTitle();
    check = setInterval(() => void sessionReport(), CHECK_MS);
    void sessionReport();
  };

  const discover = (): boolean => {
    if (stopped || (active && !active.paused)) return false;
    const element = findPlaying(document);
    if (!element) return false;
    adopt(element);
    watchTitle();
    void report();
    later();
    return true;
  };

  const audible = (value: boolean) => {
    audibleNow = value;
    clearTimeout(retry);
    if (value && discover()) return;
    if (session) {
      session.playing = value;
      void sessionReport();
    } else begin();
    if (!value) return;
    retry = setTimeout(() => {
      if (discover()) return;
      if (session) void sessionReport();
      else begin();
    }, RETRY_MS);
  };

  const resync = () => {
    if (active && !active.paused && isEligible(active)) void report();
    else if (session?.playing) void sessionReport(true);
  };

  const report = async () => {
    const element = active;
    if (stopped || !element) return;
    if (!element.isConnected && element.paused) return forget();
    if (element.readyState === 0 && element.paused) return forget();
    if (!isEligible(element)) return forget();
    const current = ++version;
    const artwork = await cover();
    if (stopped || current !== version || active !== element) return;
    const media: MediaReport = {
      ...names(),
      artwork,
      isPlaying: !element.paused && !element.ended,
      currentTime: Number.isFinite(element.currentTime) ? element.currentTime : 0,
      duration: Number.isFinite(element.duration) ? element.duration : null,
      canSkip: clickable(NEXT_BUTTONS) !== null,
      canControl: true,
    };
    reported = true;
    send({ type: 'media/report', media });
  };

  const later = () => {
    clearTimeout(delayed);
    delayed = setTimeout(() => void (session ? sessionReport() : report()), 1500);
  };

  const watchTitle = () => {
    const title = document.querySelector('title');
    if (observer || !title) return;
    observer = new MutationObserver(later);
    observer.observe(title, { childList: true, characterData: true, subtree: true });
  };

  const onMedia = (event: Event) => {
    const element = event.target;
    if (!(element instanceof HTMLMediaElement)) return;
    if (event.type === 'emptied') {
      if (element === active) later();
      return;
    }
    if (!isEligible(element)) {
      if (element === active) forget();
      return;
    }
    const playing = !element.paused && !element.ended;
    if (element !== active) {
      if (!playing || (event.type !== 'play' && active && !active.paused)) return;
      adopt(element);
    }
    if (audibleNow && (event.type === 'pause' || event.type === 'ended') && !playing && element.getRootNode() instanceof ShadowRoot) {
      clearTimeout(retry);
      retry = setTimeout(() => {
        discover();
      }, RETRY_MS);
    }
    watchTitle();
    void report();
    later();
  };

  const onHide = () => forget();

  EVENTS.forEach((name) => document.addEventListener(name, onMedia, true));
  window.addEventListener('pagehide', onHide);

  const playingNow = [...document.querySelectorAll<HTMLMediaElement>('video, audio')].find(
    (element) => !element.paused && isEligible(element),
  );
  if (playingNow) {
    adopt(playingNow);
    watchTitle();
    void report();
  }

  dropActive = forget;
  buttonToggled = () => {
    if (!session) return;
    session.playing = !session.playing;
    void sessionReport();
  };

  const stop = () => {
    EVENTS.forEach((name) => document.removeEventListener(name, onMedia, true));
    window.removeEventListener('pagehide', onHide);
    clearTimeout(delayed);
    forget();
    stopped = true;
    dropActive = null;
    buttonToggled = null;
  };

  return { stop, resync, audible };
}
