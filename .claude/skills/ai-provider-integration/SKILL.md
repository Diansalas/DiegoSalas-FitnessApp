---
name: ai-provider-integration
description: Use whenever writing or touching code that calls the AI provider (meal generation, fridge-photo extraction, AI coach). Defines the single swappable integration point, retry/error behavior, and logging rules so the provider can change later without a rewrite.
---

# AI provider integration

## One integration point, not scattered calls

All AI calls go through a single `callAIProvider(request)` function in the Supabase Edge Function layer. Every feature-specific function — `generateMealPlan()`, `extractIngredients()`, `generateWorkoutRoutine()` — calls this one function with a typed request and gets back a typed, schema-validated response. No screen, component, or client-side code calls an AI provider SDK directly, ever — the API key must never ship inside the app bundle.

Provider, model name, and API key live in one config location (Supabase secrets/env), so switching from the Gemini free tier to a paid provider later (see the master prompt's Tech Stack section) means changing this one place, not touching feature code.

## Schema validation on every response

Each feature function defines the exact JSON shape it expects (see `meal-plan-generator`, `fridge-photo-extraction`, `workout-programming-rules` for the specific contracts). Validate the AI response against that shape before using it. On a validation failure, re-prompt once with the validation error included, then surface a clear in-app error if it still doesn't validate — never pass an unvalidated or partially-malformed response through to the UI or database.

## Retry and failure behavior

- Transient failures (timeout, 5xx, rate-limit/429): retry up to twice with exponential backoff (e.g. 1s, then 3s) before giving up.
- On final failure, especially rate-limit exhaustion (realistic on a free tier), show a clear, specific in-app message ("AI is busy right now, try again in a minute") — never a raw error stack or a silently blank screen.
- Time out any single AI call after a reasonable ceiling (e.g. 30s) so the UI never hangs indefinitely waiting on a slow response.

## Logging (development only)

During development, log each request/response pair (prompt + parsed result, not raw images) to a simple debug table or console output, so generation issues are traceable. Gate this behind a dev-only flag and make sure it's off before anything resembling a real release — don't leave verbose AI logging running against real usage.

## Cost/rate awareness

Since the app starts on a free tier with real request limits, avoid redundant calls: don't regenerate a meal plan the user didn't ask to regenerate, cache/store results rather than re-deriving them on every screen visit, and batch a fridge-photo extraction as one call even when multiple photos are submitted together.
