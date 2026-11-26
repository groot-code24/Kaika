# Progress

## Milestone 1: monorepo, 0.1.0 code moved in, CI (27 Nov 2026)

Status: done locally. CI is written but has not run yet, because the repo has no GitHub remote push yet.

What changed:

* pnpm workspaces and Turborepo at the root, with `apps/mobile`, `packages/core` and `packages/ml`.
* The 0.1.0 Expo app moved to `apps/mobile`: screens, data layer, UI kit, assets, `app.json`, `eas.json`.
* Date utils moved to `@kaika/core`. Features, model, engine and the model JSON files moved to `@kaika/ml`, with no React Native imports. A lint rule blocks React Native and Expo imports in `packages/*`.
* Python export code moved to `tools/ml-python`. New `check_parity.py` runs the Python side of parity.
* GitHub Actions workflow `.github/workflows/ci.yml` runs typecheck, lint, tests and parity on Node 22.

Checks run on 27 Nov 2026:

| Check | Result |
| --- | --- |
| `pnpm turbo run typecheck lint test` | 9 of 9 tasks pass |
| Parity, TypeScript (`@kaika/ml`) | 200 cases, features within 1e-6, probabilities within 0.001 |
| Parity, Python (`check_parity.py`) | 200 cases, worst probability difference 0 |
| Mobile Jest (jest-expo) | 4 tests pass, including real component renders |
| `expo export --platform android` | Bundles, so Metro resolves the workspace packages |
| `expo-doctor` | 20 of 20 checks pass |

Not yet in place, by plan: `apps/api` (milestone 2), `packages/band` and `packages/sim` (milestone 5), and `src/features` folders in the mobile app (filled as each feature is built).
