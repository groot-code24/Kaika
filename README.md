# Kaika

A women's hormone and cycle wellness app for India, used with the Kaika wrist band. This is a monorepo: the mobile app, the shared packages, and later the API, all in one place. The full build spec is the source of truth. Choices that differ from it are in [docs/DECISIONS.md](docs/DECISIONS.md), and milestone status is in [docs/PROGRESS.md](docs/PROGRESS.md).

Kaika is a wellness tool. It does not diagnose, it is not contraception, and it does not replace a doctor.

## Layout

```text
apps/
  mobile/            Expo app (SDK 58, Expo Router). Screens in src/app, data in src/data, UI in src/ui
packages/
  core/              shared TypeScript: types, date utils
  ml/                features, model, engine, and the model JSON files in assets/ (no React Native)
tools/
  ml-python/         the Python feature code, model export and the Python parity check
docs/                decisions, progress
```

Coming in later milestones: `apps/api` (Hono on Neon Postgres), `packages/band` (band protocol and adapters) and `packages/sim` (the virtual band's body model).

Rule: `packages/*` never import React Native or Expo. They must run in Node. Lint enforces this.

## Setup

You need Node 22 or newer, pnpm 11 (`corepack enable` picks the version from package.json), and Python 3.10+ with numpy for the Python parity check.

```sh
pnpm install
pnpm check          # typecheck, lint and tests in every workspace (Turborepo)
pnpm parity         # TypeScript and Python parity against packages/ml/assets/parity.json
```

Run the app:

```sh
cd apps/mobile
pnpm start          # Expo dev server
```

Add Expo packages from `apps/mobile` with `pnpm expo install <package>`, so versions match the SDK.

In Expo Go the database is not encrypted, because Expo Go cannot include SQLCipher. An encrypted installable build comes from EAS. Run EAS commands from `apps/mobile`, where `eas.json` lives:

```sh
cd apps/mobile
pnpm dlx eas-cli build --profile preview --platform android
```

## The model

`packages/ml/assets/model.json` is a logistic regression plus 60 small trees. It was trained in Python on a synthetic cohort and exported as JSON. The app computes the same features in TypeScript (`packages/ml/src/features.ts`) and runs the model (`packages/ml/src/model.ts`). Parity is checked in both languages on 200 cases: every feature within 0.000001 and every probability within 0.001. With fewer than 14 nights of temperature, the app does not guess from the body. It shows a calendar estimate instead, labelled as such.

This is a demo model. It has never seen a real person's data, and it must not be presented as accurate.

To retrain and re-export, from the kaika-mvp repo:

```sh
cp tools/ml-python/mobile.py ../kaika-mvp/kaika/mobile.py
cp tools/ml-python/export_mobile_model.py ../kaika-mvp/
cd ../kaika-mvp && python export_mobile_model.py --out ../kaika-app/packages/ml/assets
```

Then run `pnpm parity` here. If you change a feature, change it in both `mobile.py` and `features.ts`.

## Brand

Taken from kaika.health: the text wordmark Kaika, the warm off white page colour #faf3f1, light only, plain words. The fonts are Fraunces for headings and Inter for text until the website's own fonts are confirmed. All brand values live in `apps/mobile/src/ui/theme.ts`.
