// Model files exported from Python by tools/ml-python/export_mobile_model.py.
// The demo user is one synthetic woman, used by the simulated band until packages/sim exists.
import demoJson from '../assets/demo_user.json';
import modelJson from '../assets/model.json';
import type { KaikaModel } from './model';

export type DemoUser = Record<'temp' | 'rhr' | 'hrv' | 'resp' | 'sleep_min', (number | null)[]> & { menses: number[] };

/** The per day model shipped with 0.1.0. Trained on synthetic data only. */
export const bundledModel = modelJson as unknown as KaikaModel;

export const demoUser = demoJson as unknown as DemoUser;
