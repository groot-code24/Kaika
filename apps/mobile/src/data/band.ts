// Simulated Kaika band. Until the hardware is final, the "band" replays one synthetic woman's
// nights so the whole app can be used end to end. Real band data will arrive in the same shape
// (the band data contract): one row per night with temp deviation (C), resting HR (bpm),
// HRV RMSSD (ms), respiration (breaths/min) and sleep minutes.
import { addDays, today } from '@kaika/core';
import { demoUser as D, type Log, type Night } from '@kaika/ml';
import { putLogs, putNights, setKV, getKV } from './db';

export const BAND_NAME = 'Kaika band (simulated)';

/** Days of demo history before today. The last demo night is last night. */
const N = D.menses.length;

function dateFor(i: number, end: string) {
  return addDays(end, i - (N - 1));
}

/** Load the demo history up to today, as if the band had been worn and periods logged. */
export async function loadDemo(): Promise<void> {
  const end = today();
  const nights: (Night & { source: string })[] = [];
  const logs: Log[] = [];
  for (let i = 0; i < N; i++) {
    const date = dateFor(i, end);
    nights.push({ date, temp: D.temp[i], rhr: D.rhr[i], hrv: D.hrv[i], resp: D.resp[i], sleep_min: D.sleep_min[i], source: 'band-sim' });
    if (D.menses[i] === 1) logs.push({ date, bleeding: 3, pain: null, symptoms: [], lh: null, note: null });
  }
  await putNights(nights);
  await putLogs(logs);
  await setKV('band_last_sync', end);
  await setKV('demo_mode', '1');
}

/** A sync with the simulated band. The demo history is loaded once, so this only records the time. */
export async function syncBand(): Promise<string> {
  const end = today();
  await setKV('band_last_sync', end);
  return end;
}

export async function lastSync(): Promise<string | null> {
  return getKV('band_last_sync');
}
