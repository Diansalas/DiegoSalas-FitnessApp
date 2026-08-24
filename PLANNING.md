## Project Overview

I'm building a personal fitness app for myself, with an eye toward eventually letting other people use it too — so build it multi-user-ready from the start (proper auth and per-user data isolation), even though I'm the only real user for now.

It has four main parts:

1. **Meal planning** — I enter my calorie target for my current diet stage and how many meals I want and at what times. The system generates that many meals for the day, matched to my calorie/macro target, using ingredients I tell it I have (either typed in or extracted from a photo of my fridge), filtered by how much time I want to spend cooking (10 / 15 / 30 / 45 / 60+ minutes). Every recipe — generated or my own — has photos, a step-by-step method, and either an uploaded video/photos of me making it, or a link to an existing recipe video. All recipes must be healthy.

2. **Workout plan + tracking** — I build a weekly workout plan (days, exercises, sets, reps). Each exercise has a demo video and instructions. During a workout I log every set: reps, weight, how it felt. I can see my history and progress over time.

3. **AI coach** — Onboarding collects how many days a week I want to train, how long each session should be, my body measurements, and my goals. The coach generates a full routine from that, and adjusts it over time based on my logged performance, missed sessions, and updated measurements/goals — an ongoing relationship, not a one-time quiz.

4. **Back office** — An in-app admin area (not a separate technical tool) where I can change the things that matter without touching code: recipe library content, exercise library content, calorie/macro formulas and defaults, meal-time presets, unit preferences (kg/lb, cm/in), and the parameters the AI coach uses. This needs to be genuinely friendly — guided flows and clear forms, not raw database editing.

Build quality bar: this should feel like a real, polished consumer app — clean UI, sensible empty states, loading states, and error handling, not a prototype. But get the core loop (enter calories + times → get a real meal plan; build a workout → log a real set) working end-to-end before polishing anything.

## Tech Stack

- **Framework:** Expo (React Native + Expo Router) with TypeScript — one codebase targeting iOS, Android, and web.
- **Backend:** Supabase — Postgres database, built-in Auth (email/password + Apple/Google sign-in), Storage (for recipe/exercise photos and videos and temporary fridge photos), and Row Level Security so each user only ever sees their own data.
- **AI:** Start on the **Google Gemini API free tier** (it's the one free option that does both text and vision, so it covers meal generation, the AI coach, and fridge-photo ingredient extraction with a single provider — no cost while I'm the only user). Build this behind a single small AI-provider module in a Supabase Edge Function (e.g. `generateMealPlan()`, `extractIngredients()`, `generateWorkoutRoutine()`, each calling one internal `callAIProvider()` function) — never call the AI directly from the client, and never let any screen call a provider SDK directly. This way, switching to the Claude API (or any other provider) later, once I turn on paid usage, is a change inside that one module, not a rewrite. Use it for: (a) generating meal plans from calorie target + time budget + available ingredients, (b) extracting an ingredient list from a fridge photo, (c) generating and adjusting AI-coach workout routines. Note for later: Google's free tier terms allow prompts/images sent on the free tier to be used to improve their products, with no opt-out until you're on a paid tier — worth remembering once real body-measurement and health data is flowing through it, and a good trigger for when to flip the switch to a paid provider.
- **Notifications:** Expo push notifications for meal/workout reminders.
- **State/data fetching:** your standard recommendation (e.g. TanStack Query) is fine — use your judgment and explain the choice briefly.
- **Styling:** pick one consistent system (e.g. NativeWind/Tailwind or a themed component library) so the UI stays visually coherent as it grows.

Set up the project with TypeScript strict mode, ESLint/Prettier, and a `CLAUDE.md` in the repo root summarizing this stack and these conventions so future sessions stay consistent.

## Data model (starting point — adjust as needed)

- `profiles` — user id, display name, units preference (metric/imperial), current diet stage, current daily calorie target, current macro targets.
- `meal_slots` — user's chosen meal times per day (e.g. 08:00, 13:00, 19:00), editable.
- `fridge_scans` — photo reference + extracted ingredient list + timestamp (allow deleting the photo after extraction for privacy/storage).
- `ingredients` — canonical ingredient list (name, common unit).
- `recipes` — title, source (`generated` / `user_created` / `linked_video`), calories, macros, prep time bucket (10/15/30/45/60+), photo(s), video reference or external video URL, healthy-tag, ingredients used.
- `recipe_steps` — ordered step text + optional photo/video per step.
- `meal_plan_days` / `meal_plan_entries` — which recipe fills which meal slot on which day.
- `exercises` — name, muscle group, equipment needed, demo video reference, instructions.
- `workout_plans` / `workout_plan_days` / `workout_plan_exercises` — the weekly structure (sets/reps/rest targets).
- `workout_sessions` / `exercise_logs` — actual logged sets: reps, weight, RPE/notes, timestamp.
- `measurements` — weight, body measurements, logged over time.
- `ai_coach_profile` — training days/week, session length, goals, experience level, injuries/limitations.
- `ai_coach_checkins` — periodic check-in inputs and the resulting plan adjustments.
- `app_settings` — the back-office-editable config (formulas, defaults, presets, AI coach parameters), versioned so changes can be reviewed/rolled back.

Every user-owned table needs a Row Level Security policy so a user can only read/write their own rows.

## Custom skills — already written, install before Phase 0

Rather than having Claude Code invent this logic mid-build, all nine skills below are pre-written in full (exact formulas, thresholds, schemas, and UX rules) and delivered as a separate `fitness-app-skills.zip`. Before starting Phase 0: unzip it and copy the `.claude` folder into this project's root (same level as `package.json`), then tell Claude Code: _"Read the skills in .claude/skills before we start, and follow them throughout the build."_ Claude Code will pull in the relevant one automatically whenever the work matches what it's for.

Domain logic:

- **`nutrition-formulas`** — the exact BMR/TDEE equations and macro-split ranges per goal.
- **`meal-plan-generator`** — the exact meal-generation algorithm and output contract.
- **`fridge-photo-extraction`** — the vision-extraction approach and the mandatory review-before-use rule.
- **`workout-programming-rules`** — the AI coach's programming rules: volume landmarks, progressive overload, deload cadence, substitutions.
- **`recipe-content-schema`** — the one schema shared by generated / user-created / linked-video recipes, and the cook-mode contract.
- **`admin-backoffice-ux`** — the back-office screen rules (previews, confirms, versioning, no raw editors, access control).

Engineering conventions (keep the build itself high quality, not just the product logic):

- **`ai-provider-integration`** — the single swappable AI-call module, retry/error/logging rules.
- **`supabase-schema-conventions`** — naming, required columns, default-deny RLS, migrations, storage buckets.
- **`app-quality-bar`** — the loading/empty/error-state requirement and definition of done for every phase.
