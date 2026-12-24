import { describe, expect, it } from 'vitest';
import { add, nextItem, remove, toggleItem } from './agenda';

const now = new Date(2026, 0, 10, 9, 0, 0);
const day = '2026-01-10';

describe('agenda', () => {
  it('picks the earliest upcoming open item', () => {
    let agenda = add({}, day, 'c', 'Depois', '15:00');
    agenda = add(agenda, day, 'a', 'Passou', '08:00');
    agenda = add(agenda, day, 'b', 'Antes', '10:00');
    agenda = add(agenda, day, 'd', 'Sem hora', null);
    expect(nextItem(agenda, now)?.item.id).toBe('b');
    expect(nextItem(toggleItem(agenda, day, 'b'), now)?.item.id).toBe('c');
  });

  it('rejects blank titles and drops empty days', () => {
    expect(add({}, day, 'a', '   ', null)).toEqual({});
    expect(remove(add({}, day, 'a', 'x', null), day, 'a')).toEqual({});
  });
});
