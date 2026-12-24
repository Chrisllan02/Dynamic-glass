import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMER } from './contract';
import { adjust, reconcile, remainingMs, setMinutes, toggle } from './timer';

describe('timer', () => {
  it('starts, pauses and resumes keeping the time left', () => {
    const running = toggle(DEFAULT_TIMER, 0);
    expect(running.endsAt).toBe(1500000);
    const paused = toggle(running, 60000);
    expect(paused).toMatchObject({ status: 'paused', remainingMs: 1440000, endsAt: null });
    expect(toggle(paused, 100000).endsAt).toBe(1540000);
  });

  it('finishes an expired run and restarts in full', () => {
    const done = reconcile(toggle(DEFAULT_TIMER, 0), 1500000);
    expect(done).toMatchObject({ status: 'finished', remainingMs: 0, endsAt: null });
    expect(remainingMs(toggle(done, 0), 0)).toBe(1500000);
  });

  it('respects adjust and set limits', () => {
    const running = toggle(DEFAULT_TIMER, 0);
    expect(remainingMs(adjust(running, 0, -999), 0)).toBe(1000);
    expect(adjust(DEFAULT_TIMER, 0, -999).durationMs).toBe(60000);
    expect(setMinutes(DEFAULT_TIMER, 0, 5000).durationMs).toBe(999 * 60000);
    const longer = adjust(running, 0, 5);
    expect(longer.durationMs).toBe(1800000);
    expect(longer.endsAt).toBe(1800000);
  });
});
