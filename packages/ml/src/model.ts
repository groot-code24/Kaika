import type { DayFeatures, ModelConfig } from './features';

type Tree = { feature: number[]; threshold: number[]; left: number[]; right: number[]; value: number[] };

export type KaikaModel = {
  version: string;
  trained: string;
  training_data: string;
  features: string[];
  impute: Record<string, number>;
  blend: number;
  config: ModelConfig;
  logistic: { mean: number[]; scale: number[]; coef: number[]; intercept: number };
  trees: { init: number; learning_rate: number; trees: Tree[] };
  held_out?: { women: number; days: number; auroc: number; balanced_accuracy: number };
};

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function vector(model: KaikaModel, f: DayFeatures): number[] {
  return model.features.map((k) => {
    const v = f[k];
    return typeof v === 'number' ? v : model.impute[k] ?? 0;
  });
}

/** Probability that this day is after ovulation (luteal). Average of logistic and trees. */
export function predict(model: KaikaModel, x: number[]): number {
  const lr = model.logistic;
  let z = lr.intercept;
  for (let i = 0; i < x.length; i++) z += (lr.coef[i] * (x[i] - lr.mean[i])) / lr.scale[i];
  const pLr = sigmoid(z);
  let raw = model.trees.init;
  for (const t of model.trees.trees) {
    let node = 0;
    while (t.left[node] !== -1) {
      node = x[t.feature[node]] <= t.threshold[node] ? t.left[node] : t.right[node];
    }
    raw += model.trees.learning_rate * t.value[node];
  }
  return model.blend * pLr + (1 - model.blend) * sigmoid(raw);
}
