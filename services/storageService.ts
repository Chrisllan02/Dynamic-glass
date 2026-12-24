

declare var chrome: any;

export const STORAGE_KEYS = {
  THEME: 'lumina_theme',
  DARK_MODE: 'lumina_dark_mode',
  ANIMATION: 'lumina_anim_override',
  BACKGROUND_IMAGE: 'lumina_background_image',
  USER_NAME: 'lumina_user_name', 
  USER_API_KEY: 'lumina_user_api_key_v1',
  UI_SOUNDS: 'lumina_ui_sounds_enabled',
  LINKS: 'lumina_links',
  SHOW_LINKS: 'lumina_show_links',
  
  REDUCE_MOTION: 'lumina_reduce_motion',
  GLASS_BLUR: 'lumina_glass_blur_strength',
  ONBOARDING_COMPLETED: 'lumina_onboarding_done_v1',
  
  MANUAL_LOCATION: 'lumina_manual_location',

  MODULE_CONFIG: 'lumina_module_config_v2', 
  ISLAND_CONFIG: 'lumina_island_config',
  CLOCK_CONFIG: 'lumina_clock_config',
  LAYOUT_CONFIG: 'lumina_layout_config_v1',
  APP_ICONS: 'lumina_app_icons_v3',
  
  QUOTE_CACHE: 'lumina_quote',
  QUOTE_DATE: 'lumina_quote_date',
  USER_SIGN: 'lumina_user_sign',
  HOROSCOPE_CACHE: 'lumina_horoscope_cache',
  HOROSCOPE_DATE: 'lumina_horoscope_date',
  TECH_FACT_CACHE: 'lumina_tech_fact_cache',
  TECH_FACT_DATE: 'lumina_tech_fact_date',
  
  NOTES_CONTENT: 'lumina_notes_content',
  TODO_TASKS: 'lumina_todo_tasks',
  REMINDERS_DATA: 'lumina_reminders_data',
  CALENDAR_EVENTS: 'lumina_calendar_events',
  
  FOCUS_SUBTASKS: 'lumina_focus_subtasks',
  TIMER_STATE: 'lumina_timer_state_v1',

  TOUR_COMPLETED: 'lumina_tour_completed_v2'
};

const isExtension = typeof chrome !== 'undefined' && !!chrome.storage;

const SYNC_KEYS: string[] = [
    STORAGE_KEYS.THEME,
    STORAGE_KEYS.DARK_MODE,
    STORAGE_KEYS.ANIMATION,
    STORAGE_KEYS.UI_SOUNDS,
    STORAGE_KEYS.SHOW_LINKS,
    STORAGE_KEYS.REDUCE_MOTION,
    STORAGE_KEYS.GLASS_BLUR,
    STORAGE_KEYS.ONBOARDING_COMPLETED,
    STORAGE_KEYS.TOUR_COMPLETED,
    STORAGE_KEYS.MODULE_CONFIG,
    STORAGE_KEYS.ISLAND_CONFIG,
    STORAGE_KEYS.CLOCK_CONFIG,
    STORAGE_KEYS.LAYOUT_CONFIG
];

const read = (area: any, key: string): Promise<any> =>
    new Promise((resolve) => {
        try {
            area.get([key], (result: any) => {
                if (chrome.runtime.lastError) resolve(undefined);
                else resolve(result?.[key]);
            });
        } catch {
            resolve(undefined);
        }
    });

const write = (area: any, key: string, value: any): Promise<boolean> =>
    new Promise((resolve) => {
        try {
            area.set({ [key]: value }, () => resolve(!chrome.runtime.lastError));
        } catch {
            resolve(false);
        }
    });

const erase = (area: any, key: string): Promise<void> =>
    new Promise((resolve) => {
        try {
            area.remove(key, () => {
                void chrome.runtime.lastError;
                resolve();
            });
        } catch {
            resolve();
        }
    });

const fixModes = <T>(key: string, value: T): T => {
    const config = value as any;
    return key === STORAGE_KEYS.MODULE_CONFIG && config?.weather === 'carousel' ? { ...config, weather: 'widget' } : value;
};

const MIGRATION_FLAG = 'lumina_migrated_v2';

let migration: Promise<void> | null = null;

const readMany = (area: any, keys: string[]): Promise<Record<string, any> | null> =>
    new Promise((resolve) => {
        try {
            area.get(keys, (result: any) => resolve(chrome.runtime.lastError ? null : result || {}));
        } catch {
            resolve(null);
        }
    });

const runMigration = async (): Promise<void> => {
    const state = await readMany(chrome.storage.local, [MIGRATION_FLAG]);
    if (!state || state[MIGRATION_FLAG]) return;
    const moved = Object.values(STORAGE_KEYS).filter(k => !SYNC_KEYS.includes(k));
    const synced = await readMany(chrome.storage.sync, moved);
    if (!synced) return;
    let complete = true;
    for (const [key, value] of Object.entries(synced)) {
        if (!(await write(chrome.storage.local, key, value))) complete = false;
        else if (key === STORAGE_KEYS.USER_API_KEY) await erase(chrome.storage.sync, key);
    }
    if (complete) await write(chrome.storage.local, MIGRATION_FLAG, true);
};

const migrate = (): Promise<void> => (migration ??= runMigration());

const queues: Record<string, Promise<unknown>> = {};

export const storage = {
  get: async <T>(key: string): Promise<T | null> => {
    if (isExtension) {
      await migrate();
      if (SYNC_KEYS.includes(key)) {
        const synced = await read(chrome.storage.sync, key);
        if (synced !== undefined) return fixModes(key, synced as T);
      }
      const local = await read(chrome.storage.local, key);
      return local !== undefined ? fixModes(key, local as T) : null;
    }
    const item = localStorage.getItem(key);
    if (!item) return null;
    try {
      return fixModes(key, JSON.parse(item) as T);
    } catch {
      return item as unknown as T;
    }
  },

  set: async (key: string, value: any): Promise<void> => {
    if (isExtension) {
      await migrate();
      if (SYNC_KEYS.includes(key)) {
        if (!(await write(chrome.storage.sync, key, value))) await write(chrome.storage.local, key, value);
      } else {
        await write(chrome.storage.local, key, value);
      }
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  },

  update: <T>(key: string, change: (current: T | null) => T): Promise<T> => {
    const run = async () => {
      const next = change(await storage.get<T>(key));
      await storage.set(key, next);
      return next;
    };
    const locked = (): Promise<T> =>
      typeof navigator !== 'undefined' && navigator.locks ? (navigator.locks.request(key, run) as Promise<T>) : run();
    const result = (queues[key] ?? Promise.resolve()).then(locked, locked);
    queues[key] = result.catch(() => undefined);
    return result;
  },

  remove: async (key: string): Promise<void> => {
    if (isExtension) {
        await migrate();
        return new Promise((resolve) => {
            chrome.storage.sync.remove(key, () => {
                chrome.storage.local.remove(key, resolve);
            });
        });
    } else {
        localStorage.removeItem(key);
        return Promise.resolve();
    }
  },

  clear: async (): Promise<void> => {
    if (isExtension) {
        await migrate();
        return new Promise((resolve) => {
            try {
                chrome.storage.sync.clear(() => {
                    chrome.storage.local.clear(() => {
                        resolve();
                    });
                });
            } catch (e) {
                console.error("Chrome storage clear failed", e);
                resolve();
            }
        });
    } else {
        localStorage.clear();
        return Promise.resolve();
    }
  },

  exportAll: async (): Promise<string> => {
    const data: Record<string, any> = {};
    for (const key of Object.values(STORAGE_KEYS)) {
        if (key === STORAGE_KEYS.USER_API_KEY) continue;
        const value = await storage.get(key);
        if (value !== null && value !== undefined) data[key] = value;
    }
    return JSON.stringify(data);
  }
};
