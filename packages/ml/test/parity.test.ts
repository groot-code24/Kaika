// The TypeScript model must give the same answers as the Python model it was exported from.
// The Python side of this check is tools/ml-python/check_parity.py.
import { describe, expect, it } from 'vitest';
import parityJson from '../assets/parity.json';
import { bundledModel as model } from '../src/assets';
import { dayFeatures, type Series } from '../src/features';
import { predict, vector } from '../src/model';

type Case = { index: number; abstain: boolean; features: Record<string, number | null>; probability: number };
const parity = parityJson as unknown as { model_version: string; tolerance: number; women: { series: Series; cases: Case[] }[] };

describe('parity with Python', () => {
  it('uses the same model version', () => {
    expect(parity.model_version).toBe(model.version);
  });

  it('has at least 200 cases', () => {
    expect(parity.women.reduce((a, w) => a + w.cases.length, 0)).toBeGreaterThanOrEqual(200);
  });

  it('keeps the tolerance at 0.001 or tighter', () => {
    expect(parity.tolerance).toBeLessThanOrEqual(1e-3);
  });

  it('matches features, abstain flags and probabilities', () => {
    let worst = 0;
    for (const w of parity.women) {
      const feats = dayFeatures(w.series, model.config);
      for (const c of w.cases) {
        const f = feats[c.index];
        expect(f.abstain).toBe(c.abstain);
        for (const k of model.features) {
          const want = c.features[k];
          const got = f[k] as number | null;
          if (want === null) expect(got).toBeNull();
          else expect(Math.abs((got as number) - want)).toBeLessThan(1e-6);
        }
        const p = predict(model, vector(model, f));
        worst = Math.max(worst, Math.abs(p - c.probability));
      }
    }
    expect(worst).toBeLessThan(parity.tolerance);
  });
});
