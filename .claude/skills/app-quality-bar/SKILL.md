---
name: app-quality-bar
description: Use as the definition-of-done check before considering any screen or phase complete. Defines the required states (loading/empty/error), form validation, on-device testing, and commit discipline that separate a "working demo" from a real, polished app.
---

# App quality bar / definition of done

## Every data screen needs all three states, not just the happy path

A screen that fetches or submits data isn't done until it handles:

1. **Loading** — a visible loading indicator, not a blank screen while data fetches.
2. **Empty** — a clear message plus a next action when there's genuinely no data yet (e.g. "No recipes yet — generate your first meal plan" with a button), never a bare blank list or a generic "no data" string.
3. **Error** — a clear message plus a retry action when a fetch or submit fails, never a silent failure, a raw error stack, or an infinite spinner.

Building only the happy path and calling a screen "done" is the single most common way this kind of app ends up feeling unfinished — treat these three states as part of the screen, not a follow-up polish task.

## Forms validate before submit

Inline validation with specific messages (e.g. "calorie target must be a positive number") shown as the user fills the form, not only as a toast after a failed submit. Disable the submit action while a request is in flight so a slow tap can't fire it twice.

## On-device testing is part of "done," not optional

A phase or feature isn't complete because the code compiles or "should work" — it's complete once it's actually been run on-device via Expo Go and the real flow (not just individual components) has been exercised: enter real calorie numbers, actually generate a meal plan, actually log a set. Claude Code should ask to test on-device before declaring a phase finished, not after being asked.

## Definition of done, per phase

A phase is complete when all of the following are true:

- Builds with no TypeScript errors.
- Runs on-device via Expo Go.
- The core happy path for that phase works end-to-end with real input.
- Every new screen has loading/empty/error states per the rule above.
- Changes are committed to git with a message describing what the phase added — not left as uncommitted working changes.

If any of these isn't true yet, the phase isn't finished, even if most of it looks good.
