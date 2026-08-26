@AGENTS.md

# Fitness App

Personal fitness app (meal planning, workout tracking, an AI coach, and an in-app back office), built multi-user-ready from the start, with a coach/client role on top of the same app. Master spec: `PLANNING.md`. Domain logic and engineering conventions are pre-written in `.claude/skills/` — Claude Code pulls in the relevant one automatically when the work matches.

## Stack

- Expo Router + TypeScript (strict mode), targeting iOS/Android/web from one codebase.
- Supabase: Postgres, Auth, Storage, Edge Functions. `supabase/functions/_shared/ai-provider.ts` is the single `callAIProvider()` integration point — every text/JSON AI call goes through it, nothing calls a provider SDK from the client. `generate-step-image` is a deliberate exception (image bytes out, not text/JSON) — see its own file comment.
- NativeWind (Tailwind on React Native primitives) for styling — see `tailwind.config.js` for the semantic color tokens (`background`, `surface`, `text`, `primary`, etc.). The app is **dark-only by design**, not OS-appearance-driven: the base token values ARE the dark palette (the `-dark` suffixed duplicates are kept only so any `dark:` variant class is a harmless no-op). `src/lib/theme-colors.ts` mirrors the same palette as literal hex values for the handful of native APIs (gradients, blur, shadows) that can't consume a Tailwind class. React Navigation's own header/back-button theming is forced to match in `src/app/_layout.tsx` — don't let it drift back to following `useColorScheme()`.
- TanStack Query for server state, with offline-mutation support (`src/lib/offline-mutations.ts`) and a persisted cache (`PersistQueryClientProvider` in `src/app/_layout.tsx`).
- AI: Google Gemini free tier behind `callAIProvider()` — see `.claude/skills/ai-provider-integration`. Never call an AI SDK from client code. Image generation (`generate-step-image`) is implemented but **not usable on the free tier** (Gemini's free tier has zero quota for image models — confirmed against the live API, not a guess) until the project has billing enabled.

Package manager: **npm only** — no yarn/pnpm lockfiles.

## Folder map

- `src/app/` — Expo Router routes only. `(auth)/` = sign-in/sign-up, `(tabs)/` = the 5 main sections (Today, Meals, Workouts, Coach, Settings) behind auth. `settings/clients/` = the coach-side "My Clients" area; `settings/admin/` = the Back Office (admin-only).
- `src/components/ui/` — design-system primitives: `Screen`, `HeroBackground`/`HeroBanner`, `Button`, `Card`, `Chip`, `TextField`, `Widget`/`IconBadge`, `GlassSurface` (BlurView on native, a plain tinted View on web — expo-blur ignores tint/backgroundColor on web), charts, timers.
- `src/components/` (top level) — cross-screen composites: `tab-bar.tsx` (the custom floating tab bar), `meal-row.tsx`.
- `src/lib/` — `supabase.ts` (client), `queryClient.ts`, `theme-colors.ts` (literal palette), `layout.ts` (`MAX_CONTENT_WIDTH`, the responsive-web content cap), `images.ts` (bundled hero/widget/fallback photos), `storage.ts` (Supabase Storage upload/signed-url/public-url helpers), `edge-functions.ts` (`invokeEdgeFunction()`, the one place that correctly unwraps an Edge Function's non-2xx error body).
- `src/hooks/` — one file per data domain (`use-recipes`, `use-workout-plan`, `use-coach-clients`, `use-admin-settings`, `use-app-images`, etc.). Most accept an optional `targetUserId` that defaults to the caller's own id, so a coach can drive the same hook against a client.
- `assets/images/` — `heroes/`, `widgets/`, `meal-types/`, `cook-steps/` (bundled defaults, Unsplash License), plus the app icon/splash.
- `scripts/fix-web-export-assets.js` — **must run after every `npx expo export -p web`**, see Commands below. Fixes two real bugs in the raw export output (see the script's own comment): a Vercel-specific asset path exclusion, and dynamic routes 404ing on any plain static host.
- `supabase/migrations/` — numbered SQL migrations, applied via `npx supabase db push`. Never edit the schema through the dashboard directly.
- `supabase/functions/_shared/` — `ai-provider.ts` (`callAIProvider()`, Gemini), `auth.ts` (`getAuthedUser()`), `cors.ts`, `app-settings.ts` (`getAppSetting()`, server-side read of a Back-Office-editable default).
- `supabase/functions/ai-health-check/` — deployed smoke-test proving the AI pipeline works end-to-end.

## Conventions

- DB: `snake_case`, RLS enabled the moment a table is created, in the same migration — see `.claude/skills/supabase-schema-conventions`. Coach access to client data is additive RLS policies gated through `is_coach_of()` (a `security definer` helper) layered on top of the existing per-user policies — nothing about solo use changed when that was added.
- Every screen that fetches/submits data needs loading, empty, and error states — see `.claude/skills/app-quality-bar`.
- All AI provider calls go through one Edge Function entry point — see `.claude/skills/ai-provider-integration`.
- Versioned back-office settings (`app_settings`): never mutate a row's value in place — deactivate the old row, insert a new active one. See `src/hooks/use-admin-settings.ts`.

## Known watch-items

- The project folder name (`Fitness App`) contains a space — fine for Expo Go/Metro, but a known CocoaPods footgun if `expo prebuild`/EAS Build is used later.
- Apple/Google sign-in is deferred — email/password only for now.
- **`npx expo start --tunnel` is unreliable** — Expo's bundled tunnel wraps a legacy ngrok v2 agent that ngrok's infrastructure is deprecating; expect intermittent `CommandError: failed to start tunnel` / "remote gone away". Try plain `npx expo start` (LAN) first — it may just work if nothing on the network (a VPN, in particular) is interfering. If tunnel is genuinely needed, Expo's own shared ngrok credential is ACL-locked to Expo's own infra (won't work with a plain `ngrok http` command even with that same token) — get a free personal ngrok account/authtoken instead and run the real current `ngrok` agent directly against the Metro port.
- **React Native Web + local `require()`'d images**: a bundled local image carries its own intrinsic width/height, and on web that wins over `className`-based sizing, and even over `style={StyleSheet.absoluteFill}` alone (which only sets the four inset properties, not explicit width/height). Any full-bleed/fixed-size local image on web needs an explicit numeric `width`/`height` in its `style`, not just a Tailwind class or bare `absoluteFill`. See the `FULL_BLEED_IMAGE_STYLE` pattern in `hero-image.tsx` / `widget.tsx`.
- **Vercel static hosting**: silently excludes any uploaded path containing a `node_modules` segment (unrelated to this repo's `.gitignore` — it's a hardcoded default), which is exactly where `expo export -p web` puts vendored icon fonts. Also, dynamic routes export as literal bracket-named HTML files that a plain static host can't resolve on its own. Both are handled by `scripts/fix-web-export-assets.js` — run it after every web export, before deploying.

## Phases (completed)

- **Phase 0:** scaffold, navigation shell, design-system tokens/primitives, Supabase auth.
- **Phase 1:** full database schema, Edge Function scaffold (`callAIProvider()` + Gemini, proven via `ai-health-check`).
- **Phase 2:** meal planning — targets, meal times, AI generation (text/JSON via Gemini), recipe library, Cook Mode.
- **Phase 3:** workout plans + logging, exercise library, progress history/measurements/photos.
- **Phase 4:** AI coach — onboarding, routine generation, periodic check-ins/adjustments.
- **Phase 5:** in-app Back Office (admin role), covering meal-generation defaults, nutrition formula, AI coach defaults, user management.
- **Phase 6:** push notification reminders, offline-friendly logging, EAS Build config, app icon/splash.
- **Phase 7:** coach/client roles — a coach invites a client by email, and can assign (not fully view) meal and workout plans for them, reusing the same self-use screens via an optional `targetUserId`.
- **Redesign + polish pass (post-Phase 7):** the current dark glassmorphic visual identity (see Stack above), photo-backed widgets everywhere (customizable per-slot from Back Office → Appearance, `src/hooks/use-app-images.ts`), Cook Mode per-step photo/video/AI-generate controls, and the web-build fixes in Known watch-items above.

No numbered phase is "current" right now — treat any further work as its own scoped task rather than assuming a next phase number.

## Commands

```
npm start              # expo start (LAN) -- try this first for on-device testing
npm run typecheck      # tsc --noEmit
npm run lint           # expo lint
npm run format         # prettier --write .

npx supabase db push                              # apply local migrations to the linked project
npx supabase gen types typescript --linked > src/types/database.types.ts
npx supabase functions deploy                     # deploy all Edge Functions
npx supabase secrets set GEMINI_API_KEY=...        # set/update the Gemini key (never in .env)

# Web build + deploy -- ALWAYS run the fixup script between these two steps
npx expo export -p web
node scripts/fix-web-export-assets.js
npx vercel deploy --prod --cwd ./dist              # once `vercel login` has been run once

# Native builds (needs `eas login` with a free Expo account first)
npx eas-cli build:configure                        # one-time, links this project to your Expo account
npx eas-cli build --profile preview --platform ios      # internal-distribution build, install directly on a device
npx eas-cli build --profile production --platform ios   # App Store-bound build
npx eas-cli submit --platform ios                  # upload the production build to App Store Connect
```

## Env vars

`.env` (gitignored, copy from `.env.example`): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`. `GEMINI_API_KEY` (and optional `GEMINI_MODEL`, `GEMINI_IMAGE_MODEL`, `AI_DEBUG_LOGGING`) live only as Supabase Edge Function secrets — never in `.env` or anywhere in the app.
