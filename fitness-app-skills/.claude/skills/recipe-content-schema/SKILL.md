---
name: recipe-content-schema
description: Use when building any recipe-related screen — generated recipes, user-added recipes, or linked-video recipes. Defines the one shared schema and UX contract all three paths must produce, and the step-by-step "cook mode" screen contract.
---

# Recipe content schema

## One schema, three sources

Every recipe — however it was created — is stored and rendered the same way. `source_type` is one of `generated`, `user_created`, `linked_video`.

```
{
  "id": uuid,
  "title": string,
  "source_type": "generated" | "user_created" | "linked_video",
  "hero_photo": url | null,
  "prep_time_minutes": number,       // active time
  "total_time_minutes": number,
  "servings": number,
  "calories": number,
  "macros": { "protein_g": number, "carb_g": number, "fat_g": number },
  "ingredients": [{ "name": string, "quantity": string }],
  "steps": [{ "order": number, "text": string, "photo": url | null, "video": url | null, "duration_seconds": number | null }],
  "external_video_url": url | null,  // set only for linked_video
  "healthy_tags": string[],
  "favorited": boolean,
  "created_at": timestamp
}
```

## Source-specific rules

- **`generated`** — produced by `meal-plan-generator`; already matches the schema by construction.
- **`user_created`** — the user writes their own steps (with optional photo per step and/or one summary video upload). Calories/macros can be entered manually or estimated by the AI provider from the ingredient list on request — never left blank, since meal-plan math depends on them.
- **`linked_video`** — the user pastes an existing recipe video URL (e.g. YouTube). Still require calories/macros/ingredients to be filled in (AI-estimated from a description or entered manually) so the recipe can participate in calorie-target matching like any other. The `steps` array can be minimal (e.g. one entry pointing to the video) since the video is the instructional content, but nutrition data is never optional.

## Cook mode (step-by-step screen)

- Full-screen, one step at a time, large readable text.
- Tap or swipe to move between steps; show progress (e.g. "Step 3 of 7").
- If a step has a `duration_seconds`, offer an inline timer.
- Keep the screen awake during cook mode (wake-lock) — nobody wants to unlock their phone with wet hands mid-recipe.

## Editing and versioning

Editing a `generated` recipe after it's been saved **forks** it into a new `user_created` copy rather than mutating the original — so the generation history and the user's personal tweaks stay separate and generation logic can be improved later without silently changing a recipe someone already relied on.

## Favoriting

Favoriting is a simple boolean per recipe per user; favorited recipes surface first in the recipe library and can be reused directly in a meal slot without regenerating.
