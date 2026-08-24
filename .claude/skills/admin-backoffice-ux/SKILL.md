---
name: admin-backoffice-ux
description: Use when building any back-office/admin settings screen — recipe/exercise library management, calorie formula settings, presets, AI coach parameters. Defines the UX contract that keeps the admin area safe and usable for a non-technical person.
---

# Admin back-office UX rules

The person using this back office is not a developer. Every screen in this area follows these rules.

## Every editable setting shows

1. The current value.
2. A one-line, plain-language description of what it actually affects downstream (not the field name — what it _does_).
3. Wherever feasible, a live preview of the effect before saving — e.g. changing the calorie formula's activity multiplier shows "with your current profile, today's target would become: 2,150 kcal" right on the settings screen, not just after saving.

## Confirm before anything wide-blast-radius

Changes that affect existing data or many records at once — editing the core calorie formula, deleting an exercise that's used in active workout plans, changing a meal-time preset that existing plans depend on — require an explicit confirm step that names what will be affected (e.g. "this exercise is used in 2 active plans — they'll show a substitution suggestion instead").

## Every change is versioned, nothing is silently overwritten

Settings tables keep the previous value alongside the new one (a simple history log is enough — full audit trail isn't necessary for a single-admin app, but "what was this before, and can I undo it" always is). Show a visible "revert to previous value" action next to any changed setting.

## No raw data editors in this UI

Never expose a raw JSON blob, SQL console, or generic "edit any field" table view in the in-app back office. If a setting can't yet be expressed as a proper form control (labeled inputs, dropdowns, toggles, sliders with sensible ranges), it isn't ready for this screen — leave it in Supabase Studio (the database's own dashboard) until a friendly control is built for it. Don't fake friendliness by wrapping a JSON editor in a pretty border.

## Access control — enforce it twice

The back office is only reachable when `profiles.role = 'admin'`. Check this in two places: hide the navigation entry and route on the client, **and** enforce it server-side (RLS policy or Edge Function check) on every read/write the admin screens make. Hiding a button is not access control by itself.

## Guided flows over raw forms where it matters

For anything genuinely multi-step or consequential (e.g. setting up a new diet stage, changing the AI coach's programming defaults), prefer a short wizard (one focused question per screen, sensible defaults pre-filled, a summary before saving) over a long single form. Save long forms for simple, low-stakes edits like updating a single preset value.
