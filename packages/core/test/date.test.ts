import { describe, expect, it } from 'vitest';
import { addDays, diffDays, fromKey, pretty, toKey } from '../src/date';

describe('date keys', () => {
  it('round trips a key', () => {
    expect(toKey(fromKey('2026-11-27'))).toBe('2026-11-27');
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('counts days between keys', () => {
    expect(diffDays('2026-12-01', '2026-11-27')).toBe(4);
    expect(diffDays('2026-11-27', '2026-12-01')).toBe(-4);
  });

  it('formats a short date', () => {
    expect(pretty('2026-11-27')).toBe('27 Nov');
  });
});
