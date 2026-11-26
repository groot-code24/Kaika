"""Mobile feature set and model export.

These features are written as plain loops on purpose: the TypeScript code in the app
(packages/ml/src/features.ts in the kaika monorepo) does the same steps line by line, and the parity test
checks both give the same numbers. Change one, change the other.

Input is one woman's consecutive days (no gaps in the day index; a missing night is None).
Every value on day t uses only day t and earlier.
"""
import json
import math

import numpy as np

SENSORS = ["temp", "rhr", "hrv", "resp"]
WINDOW = 28          # days of past data for the personal baseline
MIN_BASE = 5         # nights needed before a baseline exists
MIN_NIGHTS = 14      # temperature nights needed before the model answers
FFILL = 2            # carry a missing night forward at most this long
MENSES_GAP = 7       # bleeding days further apart than this start a new period
FEATURES = ["temp_dev", "temp_dev3", "rhr_dev", "rhr_dev3", "hrv_dev3", "resp_dev3",
            "days_since_period", "mean_prev_cycle_len"]
IMPUTE = {"days_since_period": 14.0, "mean_prev_cycle_len": 28.0}


def _isnum(v):
    return v is not None and not (isinstance(v, float) and math.isnan(v))


def _median(vals):
    s = sorted(vals)
    n = len(s)
    m = n // 2
    return s[m] if n % 2 else (s[m - 1] + s[m]) / 2.0


def day_features(series: dict) -> list:
    """series: dict of lists, keys SENSORS + 'menses', all the same length.
    Returns one dict per day with every feature (None when not computable) plus
    'temp_n_base' and 'abstain'."""
    n = len(series["menses"])
    out = [dict() for _ in range(n)]
    for s in SENSORS:
        raw = series[s]
        xf = [None] * n
        last_v, last_i = None, -10 ** 9
        for t in range(n):
            if _isnum(raw[t]):
                last_v, last_i = float(raw[t]), t
                xf[t] = last_v
            elif last_v is not None and t - last_i <= FFILL:
                xf[t] = last_v
        dev = [None] * n
        for t in range(n):
            past = [xf[k] for k in range(max(0, t - WINDOW), t) if xf[k] is not None]
            if xf[t] is not None and len(past) >= MIN_BASE:
                dev[t] = xf[t] - _median(past)
        for t in range(n):
            w = [dev[k] for k in range(max(0, t - 2), t + 1) if dev[k] is not None]
            out[t][f"{s}_dev"] = dev[t]
            out[t][f"{s}_dev3"] = (sum(w) / len(w)) if len(w) >= 2 else None
            if s == "temp":
                out[t]["temp_n_base"] = sum(1 for k in range(max(0, t - WINDOW), t) if _isnum(raw[k]))
    # calendar features from the period log
    mens = series["menses"]
    last_bleed = None
    last_start = None
    starts = []
    for t in range(n):
        bleed = mens[t] == 1
        if bleed and (last_bleed is None or t - last_bleed > MENSES_GAP):
            starts.append(t)
            last_start = t
        if bleed:
            last_bleed = t
        out[t]["days_since_period"] = float(t - last_start) if last_start is not None else None
        lens = [starts[i] - starts[i - 1] for i in range(1, len(starts))]
        out[t]["mean_prev_cycle_len"] = (sum(lens) / len(lens)) if lens else None
    for t in range(n):
        f = out[t]
        f["abstain"] = f["temp_n_base"] < MIN_NIGHTS or f["temp_dev"] is None or f["rhr_dev"] is None
    return out


def vector(f: dict) -> list:
    return [float(f[k]) if f[k] is not None else IMPUTE.get(k, 0.0) for k in FEATURES]


def _sigmoid(z):
    return 1.0 / (1.0 + math.exp(-z))


def predict(model: dict, x: list) -> float:
    """Reference implementation of what the app computes. Average of logistic and trees."""
    lr = model["logistic"]
    z = lr["intercept"]
    for i, v in enumerate(x):
        z += lr["coef"][i] * (v - lr["mean"][i]) / lr["scale"][i]
    p_lr = _sigmoid(z)
    g = model["trees"]
    raw = g["init"]
    for tree in g["trees"]:
        node = 0
        while tree["left"][node] != -1:
            node = tree["left"][node] if x[tree["feature"][node]] <= tree["threshold"][node] else tree["right"][node]
        raw += g["learning_rate"] * tree["value"][node]
    p_gb = _sigmoid(raw)
    return model["blend"] * p_lr + (1 - model["blend"]) * p_gb


def export_trees(gbc) -> dict:
    trees = []
    for est in gbc.estimators_[:, 0]:
        t = est.tree_
        trees.append(dict(feature=[int(v) for v in t.feature], threshold=[float(v) for v in t.threshold],
                          left=[int(v) for v in t.children_left], right=[int(v) for v in t.children_right],
                          value=[float(v) for v in t.value[:, 0, 0]]))
    prior = float(gbc.init_.class_prior_[1])
    return dict(init=math.log(prior / (1 - prior)), learning_rate=float(gbc.learning_rate), trees=trees)


def to_json(obj, path):
    with open(path, "w") as fh:
        json.dump(obj, fh, separators=(",", ":"))


def series_from_frame(g) -> dict:
    """One woman's rows from a daily frame, reindexed to consecutive days."""
    g = g.set_index("day").reindex(range(int(g["day"].min()), int(g["day"].max()) + 1))
    out = {}
    for k in SENSORS + ["menses"]:
        vals = g[k].tolist()
        out[k] = [None if (v is None or (isinstance(v, float) and np.isnan(v))) else (int(v) if k == "menses" else round(float(v), 4)) for v in vals]
    out["menses"] = [v if v is not None else 0 for v in out["menses"]]
    out["day"] = list(g.index)
    return out
