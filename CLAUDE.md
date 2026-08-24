@AGENTS.md

# Fitness App

Personal fitness app (meal planning, workout tracking, an AI coach, and an in-app back office), built multi-user-ready from the start. Master spec: `PLANNING.md`. Domain logic and engineering conventions are pre-written in `.claude/skills/` — Claude Code pulls in the relevant one automatically when the work matches.

## Stack

- Expo Router + TypeScript (strict mode), targeting iOS/Android/web from one codebase.
- Supabase: Postgres, Auth, Storage, Edge Functions. `supabase/functions/_shared/ai-provider.ts` is the single `callAIProvider()` integration point — every AI call goes through it, nothing calls a provider SDK from the client.
- NativeWind (Tailwind on React Native primitives) for styling — no separate component library; see `tailwind.config.js` for the semantic color tokens (`background`, `surface`, `text`, `primary`, etc., each with a `-dark` variant).
- TanStack Query for server state.
- AI: Google Gemini free tier, arriving in Phase 1 behind a single Supabase Edge Function (`callAIProvider()`) — see `.claude/skills/ai-provider-integration`. Never call an AI SDK from client code.

Package manager: **npm only** — no yarn/pnpm lockfiles.

## Folder map

- `src/app/` — Expo Router routes only. `(auth)/` = sign-in/sign-up, `(tabs)/` = the 5 main sections (Today, Meals, Workouts, Coach, Settings) behind auth.
- `src/components/ui/` — design-system primitives (`Screen`, `Button`, `TextField`). Add to this as real feature screens need more.
- `src/lib/` — `supabase.ts` (client), `queryClient.ts` (TanStack Query instance).
- `src/context/` — `session-context.tsx` (auth session state, `useSession()`).
- `supabase/migrations/` — numbered SQL migrations, applied via `npx supabase db push`. Never edit the schema through the dashboard directly.
- `supabase/functions/_shared/` — `ai-provider.ts` (`callAIProvider()`, Gemini), `auth.ts` (`getAuthedUser()`), `cors.ts`.
- `supabase/functions/ai-health-check/` — deployed smoke-test proving the AI pipeline works end-to-end.
- `supabase/functions/{generate-meal-plan,extract-ingredients,generate-workout-routine}/` — thin, auth-gated stubs; real logic lands with each feature's phase (see the matching skill in `.claude/skills/`).

## Conventions

- DB: `snake_case`, RLS enabled the moment a table is created, in the same migration — see `.claude/skills/supabase-schema-conventions`.
- Every screen that fetches/submits data needs loading, empty, and error states — see `.claude/skills/app-quality-bar`.
- All AI provider calls go through one Edge Function entry point — see `.claude/skills/ai-provider-integration`.

## Known watch-items

- The project folder name (`Fitness App`) contains a space — fine for Expo Go/Metro, but a known CocoaPods footgun if `expo prebuild`/EAS Build is used later.
- Apple/Google sign-in is deferred — email/password only for now.

## Phases

- **Phase 0:** scaffold, navigation shell, design-system tokens/primitives, and Supabase auth (sign up/log in/log out/session persistence) with a minimal `profiles` table.
- **Phase 1 (this phase):** the full database schema from `PLANNING.md`'s data model, and the Edge Function scaffold (`callAIProvider()` + Gemini, proven via `ai-health-check`). No feature screens yet.
- **Phase 2+:** each feature area (meal planning, workouts, AI coach, back office) adds its own screens and implements its stub Edge Function's real logic as it's built, following the relevant skill in `.claude/skills/`.

## Commands

```
npm start              # expo start
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm run format          # prettier --write .
npx supabase db push                              # apply local migrations to the linked project
npx supabase gen types typescript --linked > src/types/database.types.ts
npx supabase functions deploy                     # deploy all Edge Functions
npx supabase secrets set GEMINI_API_KEY=...        # set/update the Gemini key (never in .env)
```

## Env vars

`.env` (gitignored, copy from `.env.example`): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`. `GEMINI_API_KEY` (and optional `GEMINI_MODEL`, `AI_DEBUG_LOGGING`) live only as Supabase Edge Function secrets — never in `.env` or anywhere in the app.
