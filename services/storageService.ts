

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

  TOUR_COMPLETED: 'lumina_tour_completed_v2',
  
  LAST_ISLAND_APP: 'lumina_last_island_app'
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

export const storage = {
  get: async <T>(key: string): Promise<T | null> => {
    if (isExtension) {
      if (SYNC_KEYS.includes(key)) {
        const synced = await read(chrome.storage.sync, key);
        if (synced !== undefined) return synced as T;
        const fallback = await read(chrome.storage.local, key);
        return fallback !== undefined ? (fallback as T) : null;
      }
      const local = await read(chrome.storage.local, key);
      if (local !== undefined) return local as T;
      const old = await read(chrome.storage.sync, key);
      if (old === undefined) return null;
      if (await write(chrome.storage.local, key, old)) chrome.storage.sync.remove(key);
      return old as T;
    }
    const item = localStorage.getItem(key);
    if (!item) return null;
    try {
      return JSON.parse(item) as T;
    } catch {
      return item as unknown as T;
    }
  },

  set: async (key: string, value: any): Promise<void> => {
    if (isExtension) {
      if (SYNC_KEYS.includes(key)) {
        if (!(await write(chrome.storage.sync, key, value))) await write(chrome.storage.local, key, value);
      } else {
        await write(chrome.storage.local, key, value);
      }
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  },

  remove: async (key: string): Promise<void> => {
    if (isExtension) {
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
  },

  importAll: async (jsonString: string): Promise<boolean> => {
      try {
          const data = JSON.parse(jsonString);
          if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
          const known: string[] = Object.values(STORAGE_KEYS);
          for (const key of Object.keys(data)) {
              if (key !== STORAGE_KEYS.USER_API_KEY && known.includes(key)) {
                  await storage.set(key, data[key]);
              }
          }
          return true;
      } catch {
          return false;
      }
  }
};
