# Fitness App

A personal fitness app — meal planning with AI-generated recipes, workout plan building and logging, an AI coach that adjusts your program over time, an in-app admin back office, and a coach/client mode for assigning plans to other people. Built with Expo (React Native + Expo Router) and Supabase, targeting iOS, Android, and web from one codebase.

For the full domain spec see [`PLANNING.md`](./PLANNING.md). For engineering conventions, current architecture, and what's already been built, see [`CLAUDE.md`](./CLAUDE.md) — that's the living reference for both human developers and Claude Code sessions working on this repo.

## Requirements

- Node.js and npm (this project uses **npm only** — no yarn/pnpm lockfiles)
- A [Supabase](https://supabase.com) project (free tier is enough)
- A [Google Gemini API](https://ai.google.dev) key (free tier)
- Expo Go (App/Play Store) on a physical device for the fastest way to test, or Xcode/Android Studio for simulators

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

These two are the only values that belong in `.env` — everything else (the Gemini key, service-role keys) lives only as a Supabase Edge Function secret (see below), never on the client.

Apply the database schema and deploy the backend:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
npx supabase functions deploy
npx supabase secrets set GEMINI_API_KEY=...
```

## Running it

```bash
npm start
```

Scan the QR code with Expo Go. If your phone can't reach the dev server directly (common with a VPN active on the computer), see the tunnel note in `CLAUDE.md`'s Known watch-items — `npx expo start --tunnel` works but Expo's bundled tunnel implementation is currently unreliable; a personal ngrok account is the reliable fallback.

For web:

```bash
npx expo start --web
```

## Building a web version to deploy

```bash
npx expo export -p web
node scripts/fix-web-export-assets.js   # required -- see the script's own comment for why
npx vercel deploy --prod --cwd ./dist   # or drag the dist/ folder into Netlify, or any static host
```

Do not skip the fixup script — the raw export output 404s on every icon and every dynamic route (recipe detail, workout session, etc.) once deployed to a plain static host. See `CLAUDE.md` for the exact reasons.

## Building for a real device (TestFlight / Play internal testing)

```bash
npx eas-cli login                                   # free Expo account
npx eas-cli build:configure                         # one-time
npx eas-cli build --profile preview --platform ios  # installs directly on your own device, no store needed
```

Requires an Apple Developer Program membership ($99/year) for iOS device installs — that's an Apple requirement, not an Expo one. See `CLAUDE.md`'s Commands section for the production/App-Store-bound variant.

## Project structure

```
src/app/            Expo Router routes (screens) only
src/components/     Shared UI primitives and composites
src/hooks/          One file per data domain (TanStack Query)
src/lib/            Clients, theming, storage helpers, non-hook utilities
src/context/        React context providers (session/auth)
supabase/migrations/    Numbered SQL migrations
supabase/functions/     Edge Functions (the only place that calls the Gemini API)
scripts/            One-off maintenance scripts (currently: the web-export fixup)
.claude/skills/     Pre-written domain logic and engineering conventions
```

## Commands

```
npm start              # expo start (LAN)
npm run typecheck
npm run lint
npm run format
```

See `CLAUDE.md` for the full command reference, including Supabase, web export/deploy, and EAS build commands.
