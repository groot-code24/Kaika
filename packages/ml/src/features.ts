// Same steps as kaika/mobile.py in the Python repo, line by line. Change one, change the other.
// Input: one woman's consecutive days. A missing night is null. Day t uses only day t and earlier.

export const SENSORS = ['temp', 'rhr', 'hrv', 'resp'] as const;
export type Sensor = (typeof SENSORS)[number];

export type Series = Record<Sensor, (number | null)[]> & { menses: number[] };

export type ModelConfig = {
  window: number;
  min_base: number;
  min_nights: number;
  ffill: number;
  menses_gap: number;
};

export type DayFeatures = {
  [k: string]: number | null | boolean;
  temp_n_base: number;
  abstain: boolean;
};

function median(vals: number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const isNum = (v: number | null | undefined): v is number => typeof v === 'number' && !Number.isNaN(v);

export function dayFeatures(series: Series, cfg: ModelConfig): DayFeatures[] {
  const n = series.menses.length;
  const out: DayFeatures[] = Array.from({ length: n }, () => ({ temp_n_base: 0, abstain: true }));

  for (const s of SENSORS) {
    const raw = series[s];
    const xf: (number | null)[] = new Array(n).fill(null);
    let lastV: number | null = null;
    let lastI = -1e9;
    for (let t = 0; t < n; t++) {
      const v = raw[t];
      if (isNum(v)) {
        lastV = v;
        lastI = t;
        xf[t] = v;
      } else if (lastV !== null && t - lastI <= cfg.ffill) {
        xf[t] = lastV;
      }
    }
    const dev: (number | null)[] = new Array(n).fill(null);
    for (let t = 0; t < n; t++) {
      const past: number[] = [];
      for (let k = Math.max(0, t - cfg.window); k < t; k++) {
        const v = xf[k];
        if (v !== null) past.push(v);
      }
      const x = xf[t];
      if (x !== null && past.length >= cfg.min_base) dev[t] = x - median(past);
    }
    for (let t = 0; t < n; t++) {
      const w: number[] = [];
      for (let k = Math.max(0, t - 2); k <= t; k++) {
        const v = dev[k];
        if (v !== null) w.push(v);
      }
      out[t][`${s}_dev`] = dev[t];
      out[t][`${s}_dev3`] = w.length >= 2 ? w.reduce((a, b) => a + b, 0) / w.length : null;
      if (s === 'temp') {
        let c = 0;
        for (let k = Math.max(0, t - cfg.window); k < t; k++) if (isNum(raw[k])) c++;
        out[t].temp_n_base = c;
      }
    }
  }

  // calendar features from the period log
  let lastBleed: number | null = null;
  let lastStart: number | null = null;
  const starts: number[] = [];
  for (let t = 0; t < n; t++) {
    const bleed = series.menses[t] === 1;
    if (bleed && (lastBleed === null || t - lastBleed > cfg.menses_gap)) {
      starts.push(t);
      lastStart = t;
    }
    if (bleed) lastBleed = t;
    out[t].days_since_period = lastStart !== null ? t - lastStart : null;
    let sum = 0;
    for (let i = 1; i < starts.length; i++) sum += starts[i] - starts[i - 1];
    out[t].mean_prev_cycle_len = starts.length > 1 ? sum / (starts.length - 1) : null;
  }

  for (let t = 0; t < n; t++) {
    const f = out[t];
    f.abstain = f.temp_n_base < cfg.min_nights || f.temp_dev === null || f.rhr_dev === null;
  }
  return out;
}

/** Indexes of period starts, by the same rule the features use. */
export function periodStarts(menses: number[], gap: number): number[] {
  const starts: number[] = [];
  let lastBleed: number | null = null;
  menses.forEach((m, t) => {
    if (m === 1 && (lastBleed === null || t - lastBleed > gap)) starts.push(t);
    if (m === 1) lastBleed = t;
  });
  return starts;
}
