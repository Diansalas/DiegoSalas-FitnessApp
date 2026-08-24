# Fitness app — Claude Code skill pack

Nine pre-written skills for Claude Code, covering the domain logic (nutrition math, meal generation, fridge-photo extraction, workout programming, recipe schema, admin UX) and the engineering conventions (AI provider integration, Supabase schema/RLS, quality bar) this project needs. They're written out in full so Claude Code has exact rules, formulas, and schemas to follow instead of inventing them mid-build.

## How to install

1. Unzip this file.
2. Copy the `.claude` folder into the root of your Expo project (the same folder as `package.json`) — merge it in if a `.claude` folder already exists there.
3. In your first Claude Code session for this project, say: *"Read the skills in .claude/skills before we start, and follow them throughout the build."*

That's it — Claude Code will pull in the relevant skill automatically whenever the work matches what it's for (e.g. `nutrition-formulas` when it's computing a calorie target, `workout-programming-rules` when the AI coach generates a routine).

## What's included

- `nutrition-formulas` — BMR/TDEE/macro calculations
- `meal-plan-generator` — the meal generation algorithm and output contract
- `fridge-photo-extraction` — vision extraction + mandatory review step
- `workout-programming-rules` — AI coach programming logic
- `recipe-content-schema` — shared schema for generated / user-created / linked-video recipes
- `admin-backoffice-ux` — back-office screen rules
- `ai-provider-integration` — the single swappable AI-call module
- `supabase-schema-conventions` — naming, RLS, migrations, storage buckets
- `app-quality-bar` — definition of done for every screen and phase
