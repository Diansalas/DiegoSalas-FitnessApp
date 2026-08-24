---
name: workout-programming-rules
description: Use whenever the AI coach generates or adjusts a workout routine. Defines evidence-based programming rules — split selection, volume landmarks, progressive overload, deload cadence, and substitution logic — so the coach behaves safely and consistently instead of improvising.
---

# Workout programming rules

These are general fitness-programming heuristics (not medical advice) used to keep AI-generated routines consistent and sane. Always let a user-flagged injury or limitation override any rule below.

## Split selection by frequency

| Days/week | Recommended split                                |
| --------- | ------------------------------------------------ |
| 2–3       | Full body each session                           |
| 4         | Upper/Lower                                      |
| 5         | Upper/Lower + 1 full body, or push/pull/legs + 2 |
| 6         | Push/Pull/Legs, repeated twice                   |

Adjust toward simpler splits (full body) for beginners regardless of available days — more frequent practice of fewer movements beats a complex split early on.

## Session length → exercise count

Rough estimate: `usable_minutes = session_minutes − 10` (warm-up/cool-down). Each exercise ≈ 10 minutes including working sets and rest. `exercise_count ≈ usable_minutes / 10`, then adjust down slightly for compound-heavy sessions (they need more rest between sets) and up slightly for isolation-heavy sessions.

## Weekly volume landmarks (working sets per muscle group per week)

| Experience level            | Sets/week per major muscle group |
| --------------------------- | -------------------------------- |
| Beginner (<1 year training) | 8–12                             |
| Intermediate (1–3 years)    | 12–18                            |
| Advanced (3+ years)         | 16–22                            |

Treat these as ranges (Minimum Effective Volume to Maximum Recoverable Volume), not fixed numbers — start new users near the bottom of their range and increase over weeks based on recovery, not immediately at the top.

## Progressive overload rule

Increase weight or reps for an exercise only when **all** prescribed sets hit the top of the target rep range with good form for **two consecutive sessions**. Otherwise, repeat the same prescription, or reduce load/volume if performance is regressing. Never auto-increase load based on a single good session — that's noise, not a trend.

## Deload cadence

Program a deload week (≈40–50% volume reduction, same or lighter weight) automatically every **4–6 weeks** of progressive loading, or immediately if logged performance regresses for **2 consecutive sessions** in a row (a signal of accumulated fatigue, not just a bad day).

## Substitution logic

When equipment is unavailable or an injury is flagged, substitute an exercise that trains the **same movement pattern and muscle group**, not just "something else for that day." Keep a simple substitution table, e.g.:

- Barbell bench press → dumbbell bench press → push-up
- Barbell back squat → goblet squat → leg press
- Deadlift → Romanian deadlift → hip thrust (if lower-back limited)
- Pull-up → lat pulldown → assisted pull-up

Never simply drop a muscle group from the week because one exercise isn't available — substitute, don't omit.

## Injury / limitation handling

If a user flags an injury or limitation, exclude any movement that directly loads the affected area, substitute per the pattern above, and show a short note in the plan explaining why an exercise was swapped. Never program through reported pain. This is a safety guardrail, not a diagnosis — the app should also suggest checking with a professional for anything beyond routine soreness.

## Check-in adjustment logic

On each periodic check-in, compare logged performance against the prescription for that block, then suggest one of: **progress** (increase load/volume per the overload rule above), **hold** (repeat as-is), **deload** (per the cadence rule), or **reduce** (volume/frequency, if check-in reports missed sessions or high fatigue). Always show the reasoning behind the suggested adjustment — never change a user's plan silently without explaining why.
