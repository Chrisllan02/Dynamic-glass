import { describe, it, expect } from 'vitest';
import { parseIcs, mergeEvents } from './icsParser';

const wrap = (body: string) => `BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n${body}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
const pad = (n: number) => String(n).padStart(2, '0');

describe('parseIcs', () => {
  it('unfolds lines and unescapes text', () => {
    const [e] = parseIcs(wrap('SUMMARY:Reunião\\, plane\r\n jamento\r\nDTSTART:20260310T090000'));
    expect(e).toMatchObject({ title: 'Reunião, planejamento', date: '2026-03-10', time: '09:00' });
  });

  it('converts UTC and TZID to local time', () => {
    const local = new Date(Date.UTC(2026, 2, 10, 12, 0));
    const time = `${pad(local.getHours())}:${pad(local.getMinutes())}`;
    expect(parseIcs(wrap('SUMMARY:A\r\nDTSTART:20260310T120000Z'))[0].time).toBe(time);
    expect(parseIcs(wrap('SUMMARY:A\r\nDTSTART;TZID=America/Sao_Paulo:20260310T090000'))[0].time).toBe(time);
  });

  it('keeps all-day dates without time', () => {
    const [e] = parseIcs(wrap('SUMMARY:Feriado\r\nDTSTART;VALUE=DATE:20260101'));
    expect(e.date).toBe('2026-01-01');
    expect(e.time).toBeUndefined();
  });

  it('removes duplicates', () => {
    const one = wrap('SUMMARY:A\r\nDTSTART:20260101');
    const parsed = parseIcs(one + '\r\n' + one);
    expect(parsed).toHaveLength(1);
    expect(mergeEvents(mergeEvents({}, parsed).events, parsed).added).toBe(0);
  });

  it('ignores garbage', () => {
    expect(parseIcs('lixo qualquer')).toEqual([]);
    expect(parseIcs(wrap('SUMMARY:A\r\nDTSTART:99999999'))).toEqual([]);
  });
});
