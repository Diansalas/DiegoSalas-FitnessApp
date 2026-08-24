---
name: nutrition-formulas
description: Use whenever calculating BMR, TDEE, calorie targets, or macro splits anywhere in the app — profile setup, diet-stage changes, AI coach check-ins, or back-office formula settings. Ensures the same math is used everywhere instead of being re-derived per screen.
---

# Nutrition formulas

## BMR (Basal Metabolic Rate) — Mifflin-St Jeor equation

Use Mifflin-St Jeor, not Harris-Benedict — it's the more accurate default for most adults.

- Men: `BMR = 10 × weight_kg + 6.25 × height_cm − 5 × age_years + 5`
- Women: `BMR = 10 × weight_kg + 6.25 × height_cm − 5 × age_years − 161`

If the profile doesn't collect a binary sex field, average the two constants (+5 and −161 → use −78) rather than forcing a choice, and let a back-office setting pick which behavior is default.

## TDEE (Total Daily Energy Expenditure)

`TDEE = BMR × activity_multiplier`

| Activity level                                   | Multiplier |
| ------------------------------------------------ | ---------- |
| Sedentary (little/no exercise)                   | 1.2        |
| Light (exercise 1–3 days/week)                   | 1.375      |
| Moderate (exercise 3–5 days/week)                | 1.55       |
| Active (exercise 6–7 days/week)                  | 1.725      |
| Very active (hard daily exercise / physical job) | 1.9        |

Store the multiplier used, not just the resulting number, so it can be recalculated when inputs change.

## Calorie target by goal

- **Fat loss:** `TDEE − 15% to 20%` (equivalent to roughly a 500 kcal/day deficit for most people, ≈0.4–0.5 kg/week loss). Never generate a deficit greater than 25% without an explicit user override + an in-app warning about the tradeoffs.
- **Maintenance:** `TDEE`.
- **Muscle gain (lean bulk):** `TDEE + 10% to 15%` (roughly +250–400 kcal/day). Never exceed +20% by default — bigger surpluses mostly add fat, not muscle.

**Safety floor:** never output a calorie target below **1,200 kcal/day** for a profile marked female or **1,500 kcal/day** for a profile marked male without an explicit "I understand this is below the general safe minimum" confirmation step. This isn't a diagnosis — it's a guardrail against a formula edge case (e.g., a very light, short, older, sedentary profile) producing an unsafe number silently.

## Macro splits

Protein is the primary driver, set per kg of bodyweight; fat is set as a percentage of total calories; carbs fill the remainder.

| Goal        | Protein (g/kg bodyweight) | Fat (% of calories) | Carbs                                    |
| ----------- | ------------------------- | ------------------- | ---------------------------------------- |
| Fat loss    | 1.8–2.2                   | 25–30%              | remainder                                |
| Maintenance | 1.6–2.0                   | 25–35%              | remainder                                |
| Muscle gain | 1.6–2.2                   | 20–30%              | remainder (higher carb to fuel training) |

Conversion: 1g protein = 4 kcal, 1g carb = 4 kcal, 1g fat = 9 kcal. Always compute grams from the calorie target, not the other way around, and round to the nearest gram. If the computed carb grams would go negative (rare, only at very low calorie targets with high protein/fat inputs), reduce fat% toward the low end of its range first before touching protein.

## When to recalculate

Recalculate BMR/TDEE/targets when any of: bodyweight is updated, height/age changes, activity level changes, goal changes, or diet stage changes. Don't silently overwrite an existing target the user has manually customized — show the newly calculated number and let them accept or keep their own.

## Output contract

Every function that returns a nutrition calculation should return a structured object, not just a headline number: `{ bmr, tdee, activity_multiplier, calorie_target, protein_g, carb_g, fat_g, goal, calculated_at }`. This is what gets stored on the profile and what the back office's "formula preview" (see `admin-backoffice-ux`) renders against.
