import { describe, expect, it } from 'vitest';
import { parseMessage } from './validate';

const media = { title: 't', artist: 'a', artwork: 'https://x/y.png', isPlaying: true, currentTime: 1, duration: null, canSkip: false, canControl: true };

describe('parseMessage', () => {
  it('rejects hostile input', () => {
    const hostile: unknown[] = [
      null,
      { type: 'nope' },
      { type: 'timer/set', minutes: NaN },
      { type: 'timer/adjust', minutes: Infinity },
      { type: 'agenda/add', date: '2026-02-30', title: 'x', time: null },
      { type: 'agenda/add', date: '2026-02-01', title: 'x', time: '25:00' },
      { type: 'site/hide', host: 'a b<script>' },
      { type: 'settings/patch', patch: { admin: true } },
      { type: 'settings/patch', patch: JSON.parse('{"__proto__":{"enabled":true}}') },
      { type: 'settings/patch', patch: { hiddenSites: Array(501).fill('a.com') } },
    ];
    for (const raw of hostile) expect(parseMessage(raw)).toBeNull();
  });

  it('accepts hosts with underscore and brackets', () => {
    for (const host of ['meu_app.empresa.com', '[::1]']) {
      expect(parseMessage({ type: 'site/hide', host })).toEqual({ type: 'site/hide', host });
    }
  });

  it('refuses a media report without canControl', () => {
    expect(parseMessage({ type: 'media/report', media: { ...media, canControl: undefined } })).toBeNull();
  });

  it('drops remote artwork and cuts long titles', () => {
    const parsed = parseMessage({ type: 'media/report', media: { ...media, title: 'a'.repeat(500) } });
    expect(parsed?.type === 'media/report' && parsed.media.artwork).toBeNull();
    expect(parsed?.type === 'media/report' && parsed.media.title.length).toBe(200);
  });
});
