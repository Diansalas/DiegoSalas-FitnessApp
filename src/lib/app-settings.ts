// Client-side catalog of every back-office-editable app_settings row --
// key, TS shape, and fallback value. Mirrors the exact shapes/fallbacks
// each Edge Function reads via getAppSetting() (see
// supabase/functions/generate-meal-plan/index.ts and
// generate-workout-routine/index.ts) so the admin forms and the server
// never drift apart. Per admin-backoffice-ux, every field also gets a
// one-line plain-language description of what it actually does downstream.

import { DEFAULT_NUTRITION_FORMULA, type NutritionFormulaDefaults } from '@/lib/nutrition';

export type MealHealthyDefaults = {
  max_added_sugar_g_per_serving: number;
  deep_fry_disallowed: boolean;
  min_veg_fruit_components: number;
};

export type MealIngredientMatching = {
  min_available_ingredient_pct: number;
  max_missing_non_staple_ingredients: number;
  default_pantry_staples: string[];
};

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type AICoachProgrammingDefaults = {
  volume_landmarks_sets_per_week: Record<ExperienceLevel, { min: number; max: number }>;
  deload_cadence_weeks: { min: number; max: number };
  session_length_buffer_minutes: number;
  minutes_per_exercise: number;
  min_exercise_pool_size: number;
  min_muscle_groups_covered: number;
};

export const MEAL_HEALTHY_DEFAULTS_FALLBACK: MealHealthyDefaults = {
  max_added_sugar_g_per_serving: 10,
  deep_fry_disallowed: true,
  min_veg_fruit_components: 1,
};

export const MEAL_INGREDIENT_MATCHING_FALLBACK: MealIngredientMatching = {
  min_available_ingredient_pct: 70,
  max_missing_non_staple_ingredients: 2,
  default_pantry_staples: [
    'salt',
    'pepper',
    'cooking oil',
    'garlic',
    'onion',
    'common dried spices',
  ],
};

export const AI_COACH_PROGRAMMING_DEFAULTS_FALLBACK: AICoachProgrammingDefaults = {
  volume_landmarks_sets_per_week: {
    beginner: { min: 8, max: 12 },
    intermediate: { min: 12, max: 18 },
    advanced: { min: 16, max: 22 },
  },
  deload_cadence_weeks: { min: 4, max: 6 },
  session_length_buffer_minutes: 10,
  minutes_per_exercise: 10,
  min_exercise_pool_size: 6,
  min_muscle_groups_covered: 5,
};

export { DEFAULT_NUTRITION_FORMULA };
export type { NutritionFormulaDefaults };
