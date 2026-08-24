---
name: meal-plan-generator
description: Use when building the "generate my meals for today" flow — turning a calorie/macro target, meal count/times, available ingredients, and a time budget into actual recipes via the AI provider. Defines the exact algorithm and output contract so generation is consistent and testable.
---

# Meal plan generator

## Inputs (all required before generation runs)

1. Daily calorie target + macro grams (from `nutrition-formulas`).
2. Meal slots: count and times (e.g. 3 meals at 08:00 / 13:00 / 19:00).
3. Available ingredients: the union of the user's manual list and the latest reviewed fridge-scan result (see `fridge-photo-extraction`) — never ingredients from an unreviewed scan.
4. Time budget: one of 10 / 15 / 30 / 45 / 60+ minutes, selectable per meal or for the whole day.
5. Dietary restrictions/allergies from the profile, if any — hard constraint, never violated.

## Calorie distribution across meal slots

Default: split the daily calorie target evenly across the N meal slots, ±10% tolerance per meal to allow for realistic recipe sizing. Don't force artificial precision (e.g. a recipe doesn't need to hit exactly 683 kcal — 620–750 is a fine match for a 683 target). If the user has previously customized a per-slot split (e.g. bigger lunch, smaller dinner), respect it instead of the even default.

## What "healthy" means here (concrete, not vague)

A generated recipe must satisfy all of:

- Built from whole/minimally-processed ingredients as the base (protein + vegetables/fruit + whole-food carb source), not primarily packaged/processed foods.
- Added sugar per serving ≤ 10g, unless the dish is fruit-based (fruit's natural sugar doesn't count against this).
- Not deep-fried as the primary cooking method.
- Includes at least one vegetable or fruit component where the meal type reasonably allows it.

These are defaults — expose them as back-office-editable settings (see `admin-backoffice-ux`), don't hardcode them as unchangeable.

## Ingredient matching logic

- Prefer recipes where **at least 70%** of ingredients (by count) are already in the available-ingredients list.
- Pantry staples (salt, pepper, cooking oil, common spices) don't count against the 70% and can always be assumed available — keep an editable staples list, don't hardcode it.
- Up to 2 additional ingredients may be suggested as "you'll need to buy these" — always shown explicitly to the user, never silently assumed.
- Never invent a recipe that requires more than 2 missing (non-staple) ingredients without flagging it clearly as a lower match.

## Time budget enforcement

Track **active time** (hands-on prep/cook time) separately from **total time** (including passive time like baking, marinating, resting). A recipe fits a time bucket if its _active_ time fits — a 10-minute-active, 30-minute-total baked dish is a valid match for the "10 min" bucket, and the UI should show both numbers so this isn't confusing.

## Fallback behavior — never fake a fit

If no recipe can be generated that reasonably matches the ingredients and time budget, the generation must say so explicitly (e.g. "closest match needs 20 minutes, not 10") and offer the closest alternative — never silently stretch the definition of "10 minutes" or hallucinate a recipe that doesn't actually satisfy the constraints given.

## Output contract (strict JSON — validate before saving)

```
{
  "title": string,
  "calories": number,
  "macros": { "protein_g": number, "carb_g": number, "fat_g": number },
  "prep_time_minutes": number,      // active time
  "total_time_minutes": number,     // active + passive
  "servings": number,
  "ingredients_used": [{ "name": string, "quantity": string }],
  "ingredients_to_buy": [{ "name": string, "quantity": string }],
  "steps": [{ "order": number, "text": string }],
  "healthy_tags": string[],
  "match_quality": "exact" | "close" | "best_available"
}
```

If the AI provider's response doesn't validate against this shape, re-prompt once with the validation error before surfacing a failure to the user (see `ai-provider-integration` for the retry pattern).
