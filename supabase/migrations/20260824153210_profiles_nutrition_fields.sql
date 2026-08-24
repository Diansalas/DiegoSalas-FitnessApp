-- Adds the nutrition-formula inputs/outputs and display preferences that
-- Phase 0's minimal profiles table didn't need yet. Weight is deliberately
-- NOT duplicated here -- it's read from the latest measurements row.
alter table public.profiles
  add column display_name text,
  add column units text not null default 'metric' check (units in ('metric', 'imperial')),
  add column sex text check (sex in ('male', 'female')),
  add column height_cm numeric(5,1) check (height_cm is null or height_cm > 0),
  add column age_years integer check (age_years is null or age_years > 0),
  add column activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  add column activity_multiplier numeric(4,3) check (activity_multiplier is null or activity_multiplier > 0),
  add column goal text check (goal in ('fat_loss', 'maintenance', 'muscle_gain')),
  add column diet_stage text,
  add column pantry_staples jsonb,
  add column calorie_target_is_custom boolean not null default false,
  add column bmr numeric(6,1),
  add column tdee numeric(6,1),
  add column calorie_target integer check (calorie_target is null or calorie_target > 0),
  add column protein_g_target integer check (protein_g_target is null or protein_g_target >= 0),
  add column carb_g_target integer check (carb_g_target is null or carb_g_target >= 0),
  add column fat_g_target integer check (fat_g_target is null or fat_g_target >= 0),
  add column nutrition_calculated_at timestamptz;
