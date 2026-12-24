import type { ActivityId, IslandMessage, IslandPosition, IslandSettings, MediaAction, MediaReport } from './contract';

const MAX_TEXT = 200;
const MAX_ARTWORK = 60000;
const MAX_HOSTS = 500;
const MAX_HOST = 253;
const MAX_SECONDS = 1e7;
const ACTIVITIES: ActivityId[] = ['music', 'focus', 'agenda'];

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

const own = (obj: Obj, key: string): unknown => (Object.prototype.hasOwnProperty.call(obj, key) ? obj[key] : undefined);
const onlyKeys = (obj: Obj, keys: string[]): boolean => Object.keys(obj).every((key) => keys.includes(key));
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isBool = (value: unknown): value is boolean => typeof value === 'boolean';

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1970) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const isTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const isHost = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_HOST && /^[a-z0-9._\-:[\]]+$/.test(value);

const isId = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(value);

const isAction = (value: unknown): value is MediaAction =>
  value === 'toggle' || value === 'next' || value === 'prev' || value === 'seek';

function parsePatch(raw: unknown): Partial<IslandSettings> | null {
  if (!isObject(raw) || !onlyKeys(raw, ['enabled', 'hiddenSites', 'position', 'activities', 'sounds'])) return null;
  const patch: Partial<IslandSettings> = {};
  for (const key of Object.keys(raw)) {
    const value = raw[key];
    if (key === 'enabled' || key === 'sounds') {
      if (!isBool(value)) return null;
      patch[key] = value;
    } else if (key === 'position') {
      if (value !== 'left' && value !== 'center' && value !== 'right') return null;
      patch.position = value as IslandPosition;
    } else if (key === 'hiddenSites') {
      if (!Array.isArray(value) || value.length > MAX_HOSTS || !value.every(isHost)) return null;
      patch.hiddenSites = [...new Set(value as string[])];
    } else {
      if (!isObject(value) || !onlyKeys(value, ACTIVITIES) || !Object.values(value).every(isBool)) return null;
      patch.activities = { ...(value as Record<ActivityId, boolean>) };
    }
  }
  return patch;
}

function parseMedia(raw: unknown): MediaReport | null {
  if (!isObject(raw)) return null;
  const title = own(raw, 'title');
  const artist = own(raw, 'artist');
  const artwork = own(raw, 'artwork');
  const isPlaying = own(raw, 'isPlaying');
  const currentTime = own(raw, 'currentTime');
  const duration = own(raw, 'duration');
  const canSkip = own(raw, 'canSkip');
  const canControl = own(raw, 'canControl');
  if (!isBool(canControl)) return null;
  if (typeof title !== 'string' || typeof artist !== 'string' || !isBool(isPlaying) || !isBool(canSkip)) return null;
  if (!isNumber(currentTime) || currentTime < 0 || currentTime > MAX_SECONDS) return null;
  if (duration !== null && (!isNumber(duration) || duration < 0)) return null;
  const safeArtwork =
    typeof artwork === 'string' && artwork.length < MAX_ARTWORK && /^data:image\/(jpeg|png|webp)[;,]/.test(artwork)
      ? artwork
      : null;
  return {
    title: title.slice(0, MAX_TEXT),
    artist: artist.slice(0, MAX_TEXT),
    artwork: safeArtwork,
    isPlaying,
    currentTime,
    duration,
    canSkip,
    canControl,
  };
}

export function parseMessage(raw: unknown): IslandMessage | null {
  if (!isObject(raw)) return null;
  const type = own(raw, 'type');
  switch (type) {
    case 'timer/toggle':
    case 'timer/reset':
    case 'media/clear':
    case 'media/open-tab':
    case 'data/clear':
      return { type };
    case 'timer/adjust':
    case 'timer/set': {
      const minutes = own(raw, 'minutes');
      if (!isNumber(minutes) || Math.abs(minutes) > 999) return null;
      return { type, minutes };
    }
    case 'agenda/add': {
      const date = own(raw, 'date');
      const title = own(raw, 'title');
      const time = own(raw, 'time');
      if (!isDate(date) || typeof title !== 'string' || !title.trim()) return null;
      if (time !== null && !isTime(time)) return null;
      return { type, date, title: title.trim().slice(0, 120), time };
    }
    case 'agenda/toggle':
    case 'agenda/remove': {
      const date = own(raw, 'date');
      const id = own(raw, 'id');
      return isDate(date) && isId(id) ? { type, date, id } : null;
    }
    case 'settings/patch': {
      const patch = parsePatch(own(raw, 'patch'));
      return patch ? { type, patch } : null;
    }
    case 'site/hide':
    case 'site/show': {
      const host = own(raw, 'host');
      return isHost(host) ? { type, host } : null;
    }
    case 'media/report': {
      const media = parseMedia(own(raw, 'media'));
      return media ? { type, media } : null;
    }
    case 'media/command': {
      const action = own(raw, 'action');
      const value = own(raw, 'value');
      if (!isAction(action)) return null;
      if (value === undefined) return action === 'seek' ? null : { type, action };
      if (!isNumber(value) || value < 0 || value > MAX_SECONDS) return null;
      return { type, action, value };
    }
    default:
      return null;
  }
}
