---
name: fridge-photo-extraction
description: Use when building the fridge/pantry photo → ingredient list feature. Defines the vision-prompting approach, confidence handling, and the mandatory human-review step before any extracted ingredient reaches meal generation.
---

# Fridge photo → ingredient extraction

## Vision prompt approach

Ask the model to return only ingredients it can identify with reasonable confidence, each tagged with a confidence level. Explicitly instruct it to refuse rather than guess on: brand-specific products it can't read clearly, fully or mostly obscured items, and anything where identification would be a guess rather than a read. A shorter, honest list beats a longer, partly-invented one.

## Output contract

```
{
  "items": [
    { "name": string, "confidence": "high" | "medium" | "low", "estimated_quantity": string | null }
  ],
  "notes": string   // e.g. "photo was dark in the bottom shelf, couldn't identify those items"
}
```

## Mandatory review step — never skip this

The extracted list is **never** applied directly to meal generation. It always goes through an editable checklist screen first:

- High-confidence items pre-checked.
- Medium/low-confidence items shown but unchecked, with the confidence level visible.
- User can add anything missed, remove anything wrong, and adjust quantities, before confirming.

Only the confirmed list becomes part of "available ingredients" for `meal-plan-generator`. Treat vision output as a draft, never as ground truth.

## Multiple photos

Support scanning more than one photo in one session (e.g. fridge + pantry + freezer). Merge results into one list, deduplicating by normalized ingredient name (case-insensitive, singular/plural normalized) before the review screen — don't show the same ingredient twice from two photos.

## Failure modes to handle explicitly, not silently

- Blurry or poorly lit photo → say so, ask for a retake, don't force a guess.
- Empty or near-empty fridge → return an empty/near-empty list honestly, don't pad it.
- Non-food items in frame → ignore them, don't list them.
- Model returns nothing usable → clear error state with a retry action (see `app-quality-bar`), never a blank silent failure.

## Privacy / storage

Store the extracted ingredient list, not the raw photo, as the long-term record. Delete the raw photo from storage immediately after a successful extraction unless the user explicitly opts to keep it. This matters more than usual here because these photos and the resulting data may be processed by an AI provider whose free tier can use submissions to improve their product (see the Tech Stack notes in the master prompt) — minimizing what's retained reduces that exposure.
