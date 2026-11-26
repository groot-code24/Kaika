"""Train the on-phone model and write it, with parity cases and a demo user, for the app.

    python export_mobile_model.py --out ../kaika/packages/ml/assets

Writes model.json (the model the app runs), parity.json (200 cases the app's test must
reproduce within 0.001) and demo_user.json (one synthetic woman the simulated band replays).
The model is trained on the synthetic cohort only, so it is a demo model, labeled as such.
"""
import argparse
import datetime as dt
import os

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, balanced_accuracy_score
from sklearn.preprocessing import StandardScaler

from kaika import mobile as M
from kaika.labels import derive_ovulation
from kaika.synth import make_daily_cohort

VERSION = "0.1.0-demo"


def table(df: pd.DataFrame):
    _, lab = derive_ovulation(df)
    rows, series = [], {}
    for wid, g in df.sort_values(["id", "day"]).groupby("id"):
        s = M.series_from_frame(g)
        series[wid] = s
        feats = M.day_features(s)
        for day, f in zip(s["day"], feats):
            rows.append(dict(id=wid, day=day, abstain=f["abstain"], **{k: f[k] for k in M.FEATURES}))
    t = pd.DataFrame(rows).merge(lab[["id", "day", "labeled", "luteal"]], on=["id", "day"], how="left")
    t["labeled"] = t["labeled"].fillna(False).astype(bool)
    return t, series


def fit(t: pd.DataFrame):
    X = np.array([M.vector(r) for r in t[M.FEATURES].replace({np.nan: None}).to_dict("records")])
    y = t["luteal"].astype(int).values
    sc = StandardScaler().fit(X)
    lr = LogisticRegression(C=1.0, max_iter=2000).fit(sc.transform(X), y)
    gb = GradientBoostingClassifier(n_estimators=60, max_depth=3, learning_rate=0.1,
                                    min_samples_leaf=30, subsample=1.0, random_state=7).fit(X, y)
    return dict(
        version=VERSION, trained=dt.date.today().isoformat(),
        training_data="Synthetic cohort from kaika.synth (no real women). Demo only.",
        features=M.FEATURES, impute=M.IMPUTE, blend=0.5,
        config=dict(window=M.WINDOW, min_base=M.MIN_BASE, min_nights=M.MIN_NIGHTS,
                    ffill=M.FFILL, menses_gap=M.MENSES_GAP),
        logistic=dict(mean=sc.mean_.tolist(), scale=sc.scale_.tolist(),
                      coef=lr.coef_[0].tolist(), intercept=float(lr.intercept_[0])),
        trees=M.export_trees(gb),
    ), (sc, lr, gb)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="outputs/mobile")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    df = make_daily_cohort(n_women=120, days=180, seed=11)
    t, series = table(df)
    ids = sorted(t["id"].unique())
    test_ids = set(ids[-20:])
    use = t["labeled"] & ~t["abstain"]
    model, (sc, lr, gb) = fit(t[use & ~t["id"].isin(test_ids)])

    # held out check, also checks the JSON reference matches sklearn
    te = t[use & t["id"].isin(test_ids)]
    Xte = np.array([M.vector(r) for r in te[M.FEATURES].replace({np.nan: None}).to_dict("records")])
    p_sk = 0.5 * lr.predict_proba(sc.transform(Xte))[:, 1] + 0.5 * gb.predict_proba(Xte)[:, 1]
    p_js = np.array([M.predict(model, list(x)) for x in Xte])
    assert np.max(np.abs(p_sk - p_js)) < 1e-9, "JSON export does not match sklearn"
    yte = te["luteal"].astype(int).values
    model["held_out"] = dict(women=len(test_ids), days=int(len(te)),
                             auroc=round(float(roc_auc_score(yte, p_js)), 3),
                             balanced_accuracy=round(float(balanced_accuracy_score(yte, p_js >= 0.5)), 3))
    M.to_json(model, os.path.join(a.out, "model.json"))

    # parity cases: 20 held out women, 10 days each, from the raw series
    rng = np.random.default_rng(3)
    women = []
    for wid in sorted(test_ids):
        s = series[wid]
        feats = M.day_features(s)
        n = len(s["menses"])
        idx = sorted(rng.choice(np.arange(n), size=10, replace=False).tolist())
        cases = []
        for i in idx:
            f = feats[i]
            cases.append(dict(index=i, abstain=bool(f["abstain"]),
                              features={k: f[k] for k in M.FEATURES},
                              probability=M.predict(model, M.vector(f))))
        women.append(dict(series={k: s[k] for k in M.SENSORS + ["menses"]}, cases=cases))
    M.to_json(dict(model_version=VERSION, tolerance=1e-3, women=women), os.path.join(a.out, "parity.json"))

    # demo user for the simulated band: one held out woman, 150 days
    demo = series[sorted(test_ids)[0]]
    keep = {k: demo[k][-150:] for k in M.SENSORS + ["menses"]}
    sl = df[df["id"] == sorted(test_ids)[0]].set_index("day")["sleep"].reindex(demo["day"]).tolist()[-150:]
    keep["sleep_min"] = [None if (v is None or v != v) else int(round(float(v))) for v in sl]
    M.to_json(keep, os.path.join(a.out, "demo_user.json"))
    n_cases = sum(len(w["cases"]) for w in women)
    print(f"model {VERSION}: held out AUROC {model['held_out']['auroc']}, "
          f"balanced accuracy {model['held_out']['balanced_accuracy']}, {n_cases} parity cases, out {a.out}")


if __name__ == "__main__":
    main()
