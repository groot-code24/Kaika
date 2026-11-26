"""Python side of the parity check.

Reruns this repo's mobile.py on the series stored in packages/ml/assets/parity.json and checks
that it reproduces every recorded feature, abstain flag and probability. The TypeScript side
(packages/ml/test/parity.test.ts) checks the same file. Together they show that mobile.py,
features.ts and the exported model all agree. Needs only numpy.

    python tools/ml-python/check_parity.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import mobile as M  # noqa: E402

ASSETS = os.path.join(HERE, "..", "..", "packages", "ml", "assets")
FEATURE_TOL = 1e-6


def load(name):
    with open(os.path.join(ASSETS, name)) as fh:
        return json.load(fh)


def main() -> int:
    model = load("model.json")
    parity = load("parity.json")
    errors = []

    want_cfg = dict(window=M.WINDOW, min_base=M.MIN_BASE, min_nights=M.MIN_NIGHTS, ffill=M.FFILL, menses_gap=M.MENSES_GAP)
    if model["config"] != want_cfg:
        errors.append(f"model config {model['config']} differs from mobile.py {want_cfg}")
    if model["features"] != M.FEATURES:
        errors.append("model feature list differs from mobile.py FEATURES")
    if parity["model_version"] != model["version"]:
        errors.append(f"parity.json is for {parity['model_version']}, model.json is {model['version']}")

    cases, worst = 0, 0.0
    for w in parity["women"]:
        feats = M.day_features(w["series"])
        for c in w["cases"]:
            cases += 1
            f = feats[c["index"]]
            if f["abstain"] != c["abstain"]:
                errors.append(f"case {cases}: abstain {f['abstain']} != {c['abstain']}")
            for k in M.FEATURES:
                want, got = c["features"][k], f[k]
                if want is None or got is None:
                    if want is not got:
                        errors.append(f"case {cases}: {k} {got} != {want}")
                elif abs(got - want) >= FEATURE_TOL:
                    errors.append(f"case {cases}: {k} {got} != {want}")
            worst = max(worst, abs(M.predict(model, M.vector(f)) - c["probability"]))

    if cases < 200:
        errors.append(f"only {cases} parity cases, need at least 200")
    if worst >= parity["tolerance"]:
        errors.append(f"worst probability difference {worst:.2e} is not below {parity['tolerance']}")

    for e in errors[:20]:
        print("FAIL", e)
    if errors:
        print(f"{len(errors)} parity failures")
        return 1
    print(f"python parity ok: {cases} cases, worst probability difference {worst:.2e}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
