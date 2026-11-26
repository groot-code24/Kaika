# Decisions

Every choice that differs from, or fills a gap in, the build specification. Newest last.

## Milestone 1

**D1. Repo root is the existing kaika-app repository, not a new `kaika/` folder.**
The spec's layout starts at `kaika/`. We converted the existing repo in place so git history is kept. The layout inside the root matches section 4.

**D2. pnpm isolated installs, no hoisting.**
Expo docs (monorepos guide, checked 27 Nov 2026) say SDK 54+ supports pnpm's default isolated `node_modules`, with `nodeLinker: hoisted` in `pnpm-workspace.yaml` only as a fallback. The isolated default works (Metro export, jest-expo and `expo-doctor` all pass), so we keep it. No custom `metro.config.js`: Expo configures Metro for monorepos automatically since SDK 52.

**D3. pnpm supply chain settings.**
pnpm 11 holds back releases newer than its minimum release age. On first install it added `minimumReleaseAgeExclude` entries to `pnpm-workspace.yaml` for the Expo 58 packages the app already pinned. We keep them. When those packages are upgraded, remove their old entries. `@parcel/watcher` (from Jest) has its build script turned off in `allowBuilds`, because it ships prebuilt binaries per platform.

**D4. Two ESLint majors.**
`eslint-config-expo` 58 depends on `eslint-plugin-react` 7.37, which crashes on ESLint 10 (`getFilename is not a function`), even though its peer range says `eslint >=8.10`. The mobile app is pinned to ESLint 9 and lints with `expo lint` and `eslint-config-expo/flat`. The pure packages lint with ESLint 10 and typescript-eslint from the root `eslint.config.mjs`. Move mobile to 10 when eslint-config-expo supports it.

**D5. Packages are consumed as TypeScript source.**
`@kaika/core` and `@kaika/ml` export `./src/index.ts` directly, with no build step. Metro, Vitest and Jest compile them. The API (milestone 2) will run them through its bundler or tsx. If the API host needs plain JS, we add a build then.

**D6. Model assets live in `packages/ml/assets`, including the demo user.**
`tools/ml-python/export_mobile_model.py` writes `model.json`, `parity.json` and `demo_user.json` there, as section 4 says. The demo user is read by the mobile app's simulated band until `packages/sim` replaces it in milestone 5. `@kaika/ml` exposes them as `bundledModel` and `demoUser`.

**D7. Parity in CI checks both sides against the checked-in file.**
Retraining needs the kaika-mvp repo and its data, so CI does not retrain. Instead, the TypeScript test checks `features.ts` and `model.ts` against `parity.json`, and `tools/ml-python/check_parity.py` checks this repo's `mobile.py` against the same file. If either side changes alone, CI fails. The Python check needs only numpy.

**D8. Test runners.**
Packages use Vitest (spec section 3). The mobile app uses Jest with jest-expo, using the pnpm `transformIgnorePatterns` from the Expo unit testing guide, plus `@kaika/.*` so workspace source is transformed. The 0.1.0 parity and engine tests moved from Jest to Vitest in `packages/ml/test` with the same assertions. The case count check is now "at least 200", per spec section 12.

**D9. Lint fixes to 0.1.0 code.**
The first lint run found three problems in moved code. Two were unescaped apostrophes in onboarding text, now typographic apostrophes. The third was `react-hooks/set-state-in-effect` in `src/data/store.tsx`. The first load now sets state only in the promise callbacks, and ignores the result if the component has unmounted. Behaviour is unchanged.

**D10. Node version.**
CI runs Node 22, the API target in section 3. Local development on newer Node, such as 24, also works.
