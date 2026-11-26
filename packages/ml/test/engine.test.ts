// The engine on the demo user: answers when it has enough nights, abstains when it does not.
import { addDays } from '@kaika/core';
import { describe, expect, it } from 'vitest';
import { bundledModel as model, demoUser as D } from '../src/assets';
import { analyse, type Log, type Night } from '../src/engine';

const END = '2026-11-27';

function build(n: number) {
  const N = D.menses.length;
  const nights: Night[] = [];
  const logs: Log[] = [];
  for (let i = N - n; i < N; i++) {
    const date = addDays(END, i - (N - 1));
    nights.push({ date, temp: D.temp[i], rhr: D.rhr[i], hrv: D.hrv[i], resp: D.resp[i], sleep_min: D.sleep_min[i] });
    if (D.menses[i] === 1) logs.push({ date, bleeding: 3, pain: null, symptoms: [], lh: null, note: null });
  }
  return { nights, logs };
}

describe('engine', () => {
  it('uses the wearable model with full history and finds ovulations', () => {
    const { nights, logs } = build(150);
    const s = analyse(model, nights, logs, END);
    expect(s.days).toHaveLength(150);
    expect(s.days.filter((d) => d.source === 'wearable').length).toBeGreaterThan(80);
    expect(s.lastPeriodStart).not.toBeNull();
    expect(s.nextPeriod).not.toBeNull();
  });

  it('falls back to the calendar with only a few nights', () => {
    const { nights, logs } = build(10);
    const s = analyse(model, nights, logs, END);
    expect(s.days.every((d) => d.source !== 'wearable')).toBe(true);
    expect(s.nightsTracked).toBeLessThan(model.config.min_nights);
  });

  it('works with no data at all', () => {
    const s = analyse(model, [], [], END);
    expect(s.today.phase).toBe('unknown');
    expect(s.cycleDay).toBeNull();
  });
});
