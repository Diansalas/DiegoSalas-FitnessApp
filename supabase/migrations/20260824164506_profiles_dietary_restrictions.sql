-- Hard constraint meal-plan-generator must never violate. text[] (not
-- jsonb) matches the recipes.healthy_tags precedent -- a flat tag list
-- needs no nested shape. Freeform, no CHECK enum: allergies/diets are
-- open-ended ("shellfish", "keto", "no cilantro").
alter table public.profiles
  add column dietary_restrictions text[] not null default '{}';
