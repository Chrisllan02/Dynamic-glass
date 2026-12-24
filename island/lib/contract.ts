export type ActivityId = 'music' | 'focus' | 'agenda';
export type IslandPosition = 'left' | 'center' | 'right';
export interface IslandSettings { enabled: boolean; hiddenSites: string[]; position: IslandPosition; activities: Record<ActivityId, boolean>; sounds: boolean; }
export const DEFAULT_SETTINGS: IslandSettings = { enabled: true, hiddenSites: [], position: 'center', activities: { music: true, focus: true, agenda: true }, sounds: false };
export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';
export interface TimerState { status: TimerStatus; durationMs: number; remainingMs: number; endsAt: number | null; }
export const DEFAULT_TIMER: TimerState = { status: 'idle', durationMs: 1500000, remainingMs: 1500000, endsAt: null };
export interface MediaState { tabId: number; title: string; artist: string; artwork: string | null; isPlaying: boolean; currentTime: number; duration: number | null; canSkip: boolean; canControl: boolean; updatedAt: number; }
export type MediaReport = Omit<MediaState, 'tabId' | 'updatedAt'>;
export type MediaAction = 'toggle' | 'next' | 'prev' | 'seek';
export interface AgendaItem { id: string; title: string; time: string | null; completed: boolean; }
export type Agenda = Record<string, AgendaItem[]>;
export const KEYS = { settings: 'island_settings', timer: 'island_timer', agenda: 'island_agenda', media: 'island_media' } as const;
export type IslandMessage =
  | { type: 'timer/toggle' } | { type: 'timer/reset' } | { type: 'timer/adjust'; minutes: number } | { type: 'timer/set'; minutes: number }
  | { type: 'agenda/add'; date: string; title: string; time: string | null } | { type: 'agenda/toggle'; date: string; id: string } | { type: 'agenda/remove'; date: string; id: string }
  | { type: 'settings/patch'; patch: Partial<IslandSettings> } | { type: 'site/hide'; host: string } | { type: 'site/show'; host: string }
  | { type: 'media/report'; media: MediaReport } | { type: 'media/clear' } | { type: 'media/command'; action: MediaAction; value?: number } | { type: 'media/open-tab' }
  | { type: 'data/clear' };
export type TabMessage = { type: 'media/perform'; action: MediaAction; value?: number } | { type: 'site/host' } | { type: 'media/resync' } | { type: 'media/audible'; audible: boolean };
