import type { TimerState } from './contract';

const MINUTE = 60000;
const MIN_LEFT = 1000;
const MAX_MS = 999 * MINUTE;

const clampMinutes = (minutes: number): number => Math.min(999, Math.max(1, Math.round(minutes)));
const clampMs = (ms: number, min: number): number => Math.min(MAX_MS, Math.max(min, ms));

export function remainingMs(timer: TimerState, now: number): number {
  if (timer.status === 'running' && timer.endsAt !== null) return Math.max(0, timer.endsAt - now);
  return Math.max(0, timer.remainingMs);
}

export function finish(timer: TimerState, _now: number): TimerState {
  return { status: 'finished', durationMs: timer.durationMs, remainingMs: 0, endsAt: null };
}

export function reconcile(timer: TimerState, now: number): TimerState {
  if (timer.status !== 'running') return timer;
  return timer.endsAt === null || timer.endsAt <= now ? finish(timer, now) : timer;
}

export function toggle(timer: TimerState, now: number): TimerState {
  const current = reconcile(timer, now);
  if (current.status === 'running') {
    return { ...current, status: 'paused', remainingMs: remainingMs(current, now), endsAt: null };
  }
  const left = current.status === 'paused' ? current.remainingMs : current.durationMs;
  return { ...current, status: 'running', remainingMs: left, endsAt: now + left };
}

export function reset(timer: TimerState, _now: number): TimerState {
  return { status: 'idle', durationMs: timer.durationMs, remainingMs: timer.durationMs, endsAt: null };
}

export function adjust(timer: TimerState, now: number, minutes: number): TimerState {
  const current = reconcile(timer, now);
  const delta = minutes * MINUTE;
  if (current.status === 'running') {
    const before = remainingMs(current, now);
    const left = clampMs(before + delta, MIN_LEFT);
    const duration = clampMs(Math.max(current.durationMs + (left - before), left), MINUTE);
    return { ...current, durationMs: duration, remainingMs: left, endsAt: now + left };
  }
  if (current.status === 'paused') {
    const left = clampMs(current.remainingMs + delta, MIN_LEFT);
    const duration = clampMs(Math.max(current.durationMs + (left - current.remainingMs), left), MINUTE);
    return { ...current, durationMs: duration, remainingMs: left };
  }
  const duration = clampMs(current.durationMs + delta, MINUTE);
  return { status: 'idle', durationMs: duration, remainingMs: duration, endsAt: null };
}

export function setMinutes(_timer: TimerState, _now: number, minutes: number): TimerState {
  const duration = clampMinutes(minutes) * MINUTE;
  return { status: 'idle', durationMs: duration, remainingMs: duration, endsAt: null };
}
