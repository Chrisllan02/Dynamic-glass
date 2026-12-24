import type { IslandMessage, MediaAction, MediaReport } from './contract';

type Send = (message: IslandMessage) => unknown;

const EVENTS = ['play', 'pause', 'seeked', 'loadedmetadata', 'durationchange', 'ended', 'emptied', 'volumechange'];
const NEXT_BUTTONS = '.ytp-next-button, ytmusic-player-bar .next-button, [data-testid="control-button-skip-forward"]';
const PREV_BUTTONS = '.ytp-prev-button, ytmusic-player-bar .previous-button, [data-testid="control-button-skip-back"]';
const ART_SIZE = 128;
const MAX_ARTWORK = 60000;

let active: HTMLMediaElement | null = null;

function isEligible(element: HTMLMediaElement): boolean {
  if (element.muted || element.volume <= 0) return false;
  const { duration } = element;
  return !Number.isFinite(duration) || duration >= 15;
}

const clickable = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);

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
  if (!element) return;
  if (action === 'toggle') {
    if (element.paused) void element.play().catch(() => undefined);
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

export function startMediaReporter(send: Send): () => void {
  const cache = new Map<string, string | null>();
  let delayed: ReturnType<typeof setTimeout> | undefined;
  let observer: MutationObserver | null = null;
  let stopped = false;
  let reported = false;
  let version = 0;

  const forget = () => {
    active = null;
    observer?.disconnect();
    observer = null;
    if (reported) send({ type: 'media/clear' });
    reported = false;
  };

  const report = async () => {
    const element = active;
    if (stopped || !element) return;
    if (!element.isConnected && element.paused) return forget();
    if (element.readyState === 0 && element.paused) return forget();
    if (!isEligible(element)) return forget();
    const current = ++version;
    const source = artworkSource();
    let artwork: string | null = null;
    if (source) {
      if (!cache.has(source)) {
        const encoded = await encodeArtwork(source);
        if (cache.size >= 20) cache.clear();
        cache.set(source, encoded);
      }
      artwork = cache.get(source) ?? null;
    }
    if (stopped || current !== version || active !== element) return;
    const metadata = navigator.mediaSession?.metadata;
    const media: MediaReport = {
      title: (metadata?.title || document.title).slice(0, 200),
      artist: (metadata?.artist || location.hostname.replace(/^www\./, '')).slice(0, 200),
      artwork,
      isPlaying: !element.paused && !element.ended,
      currentTime: Number.isFinite(element.currentTime) ? element.currentTime : 0,
      duration: Number.isFinite(element.duration) ? element.duration : null,
      canSkip: clickable(NEXT_BUTTONS) !== null,
    };
    reported = true;
    send({ type: 'media/report', media });
  };

  const later = () => {
    clearTimeout(delayed);
    delayed = setTimeout(() => void report(), 1500);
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
      active = element;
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
    active = playingNow;
    watchTitle();
    void report();
  }

  return () => {
    EVENTS.forEach((name) => document.removeEventListener(name, onMedia, true));
    window.removeEventListener('pagehide', onHide);
    clearTimeout(delayed);
    forget();
    stopped = true;
  };
}
