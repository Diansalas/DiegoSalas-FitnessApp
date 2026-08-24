-- Back-office-ready defaults for meal-plan-generator, per
-- admin-backoffice-ux (no admin UI built yet -- these rows are what a
-- future settings screen will edit). The Edge Function reads these with a
-- hardcoded fallback if the row is missing/inactive.
insert into public.app_settings (setting_key, value, description, is_active)
values
  (
    'meal_healthy_defaults',
    '{"max_added_sugar_g_per_serving": 10, "deep_fry_disallowed": true, "min_veg_fruit_components": 1}'::jsonb,
    'Thresholds meal-plan-generator uses to decide whether a generated recipe counts as "healthy".',
    true
  ),
  (
    'meal_ingredient_matching',
    '{"min_available_ingredient_pct": 70, "max_missing_non_staple_ingredients": 2, "default_pantry_staples": ["salt", "pepper", "cooking oil", "garlic", "onion", "common dried spices"]}'::jsonb,
    'Thresholds meal-plan-generator uses for ingredient-match quality and the default pantry-staples list.',
    true
  );
