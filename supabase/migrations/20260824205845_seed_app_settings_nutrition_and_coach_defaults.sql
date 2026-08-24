-- Extends app_settings to the other two categories PLANNING.md names
-- ("formulas, defaults, ... AI coach parameters") that predate this phase
-- and were hardcoded in src/lib/nutrition.ts and generate-workout-routine's
-- prompt. Values below match those hardcoded constants exactly -- no
-- behavior change on migration day, only a place to edit them going
-- forward. Same pattern as 20260824164508_seed_app_settings_meal_defaults.sql.
insert into public.app_settings (setting_key, value, description, is_active)
values
  (
    'nutrition_formula_defaults',
    '{
      "activity_multipliers": {"sedentary": 1.2, "light": 1.375, "moderate": 1.55, "active": 1.725, "very_active": 1.9},
      "calorie_target_factor": {"fat_loss": 0.825, "maintenance": 1, "muscle_gain": 1.125},
      "protein_g_per_kg": {"fat_loss": 2.0, "maintenance": 1.8, "muscle_gain": 1.9},
      "fat_percent": {"fat_loss": 0.275, "maintenance": 0.3, "muscle_gain": 0.25},
      "safety_floor_kcal": {"male": 1500, "female": 1200}
    }'::jsonb,
    'The Mifflin-St Jeor activity multipliers, per-goal calorie/protein/fat factors, and minimum-safe-calorie floors used to calculate everyone''s daily targets.',
    true
  ),
  (
    'ai_coach_programming_defaults',
    '{
      "volume_landmarks_sets_per_week": {
        "beginner": {"min": 8, "max": 12},
        "intermediate": {"min": 12, "max": 18},
        "advanced": {"min": 16, "max": 22}
      },
      "deload_cadence_weeks": {"min": 4, "max": 6},
      "session_length_buffer_minutes": 10,
      "minutes_per_exercise": 10,
      "min_exercise_pool_size": 6,
      "min_muscle_groups_covered": 5
    }'::jsonb,
    'The volume/deload targets and exercise-pool-size guard the AI coach uses to build and adjust routines.',
    true
  );
