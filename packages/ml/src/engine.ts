// Turns stored nights and logs into what the screens show. Pure functions, no storage.
import { addDays, diffDays } from '@kaika/core';
import { dayFeatures, periodStarts, SENSORS, type Series } from './features';
import { predict, vector, type KaikaModel } from './model';

export type Night = { date: string; temp: number | null; rhr: number | null; hrv: number | null; resp: number | null; sleep_min: number | null };
export type Log = { date: string; bleeding: number; pain: number | null; symptoms: string[]; lh: string | null; note: string | null };

export type Phase = 'period' | 'follicular' | 'fertile' | 'luteal' | 'unknown';

export type DayResult = {
  date: string;
  phase: Phase;
  source: 'log' | 'wearable' | 'calendar' | 'none';
  probability: number | null; // P(after ovulation), wearable model only
  tempDev: number | null;
  rhrDev: number | null;
  hrvDev: number | null;
  sleepMin: number | null;
};

export type Summary = {
  days: DayResult[];
  today: DayResult;
  cycleDay: number | null;
  lastPeriodStart: string | null;
  ovulation: { date: string; confirmedOn: string } | null;
  nextPeriod: string | null;
  nightsTracked: number;
  nightsNeeded: number;
  confidence: 'low' | 'medium' | 'high' | null;
};

/** Bleeding 2 or more (light, medium, heavy) counts as a period day. Spotting (1) does not. */
export const isPeriodDay = (bleeding: number) => bleeding >= 2;

export function analyse(model: KaikaModel, nights: Night[], logs: Log[], todayKey: string): Summary {
  const keys = [...nights.map((n) => n.date), ...logs.map((l) => l.date)].sort();
  const first = keys.length ? (keys[0] < todayKey ? keys[0] : todayKey) : todayKey;
  const n = diffDays(todayKey, first) + 1;
  const nightBy = new Map(nights.map((x) => [x.date, x]));
  const logBy = new Map(logs.map((x) => [x.date, x]));
  const dates = Array.from({ length: n }, (_, i) => addDays(first, i));

  const series = { menses: dates.map((d) => (isPeriodDay(logBy.get(d)?.bleeding ?? 0) ? 1 : 0)) } as Series;
  for (const s of SENSORS) series[s] = dates.map((d) => nightBy.get(d)?.[s] ?? null);

  const cfg = model.config;
  const feats = dayFeatures(series, cfg);
  const prob = feats.map((f) => (f.abstain ? null : predict(model, vector(model, f))));
  const starts = periodStarts(series.menses, cfg.menses_gap);
  const lastStart = starts.length ? starts[starts.length - 1] : null;
  const lens = starts.slice(1).map((s, i) => s - starts[i]);
  const meanLen = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : 28;

  // ovulation in the current cycle: first day of two in a row with P >= 0.5, ovulation the day before
  let ovIdx: number | null = null;
  let confIdx: number | null = null;
  if (lastStart !== null) {
    for (let i = lastStart + 6; i < n - 1; i++) {
      const a = prob[i];
      const b = prob[i + 1];
      if (a !== null && b !== null && a >= 0.5 && b >= 0.5) {
        ovIdx = i - 1;
        confIdx = i + 1;
        break;
      }
    }
  }

  const days: DayResult[] = dates.map((date, i) => {
    const f = feats[i];
    const night = nightBy.get(date);
    const base = {
      date,
      probability: prob[i],
      tempDev: (f.temp_dev as number | null) ?? null,
      rhrDev: (f.rhr_dev as number | null) ?? null,
      hrvDev: (f.hrv_dev3 as number | null) ?? null,
      sleepMin: night?.sleep_min ?? null,
    };
    if (series.menses[i] === 1) return { ...base, phase: 'period', source: 'log' };
    const p = prob[i];
    if (p !== null) return { ...base, phase: p >= 0.5 ? 'luteal' : 'follicular', source: 'wearable' };
    const dsp = f.days_since_period as number | null;
    if (dsp === null) return { ...base, phase: 'unknown', source: 'none' };
    const ov = Math.round(meanLen) - 14;
    const phase: Phase = dsp < ov - 3 ? 'follicular' : dsp <= ov + 1 ? 'fertile' : 'luteal';
    return { ...base, phase, source: 'calendar' };
  });

  const t = days[n - 1];
  const pToday = prob[n - 1];
  const confidence = pToday === null ? null : Math.abs(pToday - 0.5) > 0.4 ? 'high' : Math.abs(pToday - 0.5) > 0.2 ? 'medium' : 'low';
  const ovulation = ovIdx !== null && confIdx !== null ? { date: dates[ovIdx], confirmedOn: dates[confIdx] } : null;
  const nextPeriod = lastStart === null ? null : ovulation ? addDays(ovulation.date, 14) : addDays(dates[lastStart], Math.round(meanLen));

  return {
    days,
    today: t,
    cycleDay: lastStart === null ? null : n - lastStart,
    lastPeriodStart: lastStart === null ? null : dates[lastStart],
    ovulation,
    nextPeriod,
    nightsTracked: feats[n - 1].temp_n_base,
    nightsNeeded: cfg.min_nights,
    confidence,
  };
}
