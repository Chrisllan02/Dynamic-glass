import { describe, it, expect, beforeEach, vi } from 'vitest';

type Data = Record<string, any>;

const area = (data: Data) => ({
  get: (keys: string[], done: (r: Data) => void) => done(Object.fromEntries(keys.filter(k => k in data).map(k => [k, data[k]]))),
  set: (items: Data, done: () => void) => { Object.assign(data, items); done(); },
  remove: (key: string, done?: () => void) => { delete data[key]; done?.(); },
  clear: (done: () => void) => { Object.keys(data).forEach(k => delete data[k]); done(); }
});

let sync: Data;
let local: Data;

const open = async () => {
  vi.resetModules();
  return (await import('./storageService')).storage;
};

beforeEach(() => {
  sync = {};
  local = {};
  vi.stubGlobal('chrome', { runtime: {}, storage: { sync: area(sync), local: area(local) } });
});

const KEY = 'lumina_todo_tasks';

describe('migration from sync to local', () => {
  it('brings a value that exists only in sync and keeps it there', async () => {
    sync[KEY] = ['antigo'];
    sync.lumina_user_api_key_v1 = 'chave';
    const storage = await open();
    expect(await storage.get(KEY)).toEqual(['antigo']);
    expect(await storage.get('lumina_user_api_key_v1')).toBe('chave');
    expect(sync[KEY]).toEqual(['antigo']);
    expect(local.lumina_user_api_key_v1).toBe('chave');
    expect(sync).not.toHaveProperty('lumina_user_api_key_v1');
  });

  it('keeps the key in sync when the local copy fails', async () => {
    sync.lumina_user_api_key_v1 = 'chave';
    (globalThis as any).chrome.storage.local.set = (_: Data, done: () => void) => {
      (globalThis as any).chrome.runtime.lastError = { message: 'cheio' };
      done();
      delete (globalThis as any).chrome.runtime.lastError;
    };
    await (await open()).get(KEY);
    expect(sync.lumina_user_api_key_v1).toBe('chave');
  });

  it('keeps a value that exists only in local', async () => {
    local[KEY] = ['deste computador'];
    expect(await (await open()).get(KEY)).toEqual(['deste computador']);
  });

  it('prefers sync once and keeps later local edits', async () => {
    local[KEY] = ['velho'];
    sync[KEY] = ['novo'];
    const storage = await open();
    expect(await storage.get(KEY)).toEqual(['novo']);
    await storage.set(KEY, ['editado']);
    expect(await (await open()).get(KEY)).toEqual(['editado']);
  });

  it('does not overwrite a write made before any read', async () => {
    sync[KEY] = ['antigo'];
    const storage = await open();
    await storage.set(KEY, ['novo']);
    expect(await storage.get(KEY)).toEqual(['novo']);
  });

  it('brings nothing back after clear', async () => {
    sync[KEY] = ['antigo'];
    const storage = await open();
    await storage.get(KEY);
    await storage.clear();
    expect(await storage.get(KEY)).toBeNull();
    expect(await (await open()).get(KEY)).toBeNull();
  });
});

describe('weather mode', () => {
  it('reads a saved rotation as fixed', async () => {
    sync.lumina_module_config_v2 = { weather: 'carousel', tech: 'carousel' };
    expect(await (await open()).get('lumina_module_config_v2')).toEqual({ weather: 'widget', tech: 'carousel' });
  });
});

describe('update', () => {
  it('applies concurrent changes on the stored value', async () => {
    const storage = await open();
    await Promise.all(['a', 'b'].map(item => storage.update<string[]>(KEY, list => [...(list || []), item])));
    expect(await storage.get(KEY)).toEqual(['a', 'b']);
  });
});
