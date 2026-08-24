// Real implementation, per .claude/skills/meal-plan-generator. Generates
// one recipe per input meal slot in a single callAIProvider() call. Calling
// this again with a single-element meal_slots array regenerates just that
// slot -- no separate endpoint needed.

import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { callAIProvider, AIProviderError } from '../_shared/ai-provider.ts';
import { getAppSetting } from '../_shared/app-settings.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

const MEAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'meal_slot_id',
    'title',
    'calories',
    'macros',
    'prep_time_minutes',
    'total_time_minutes',
    'servings',
    'ingredients_used',
    'ingredients_to_buy',
    'steps',
    'healthy_tags',
    'match_quality',
  ],
  properties: {
    meal_slot_id: { type: 'string' },
    title: { type: 'string', minLength: 1 },
    calories: { type: 'integer', minimum: 0 },
    macros: {
      type: 'object',
      additionalProperties: false,
      required: ['protein_g', 'carb_g', 'fat_g'],
      properties: {
        protein_g: { type: 'integer', minimum: 0 },
        carb_g: { type: 'integer', minimum: 0 },
        fat_g: { type: 'integer', minimum: 0 },
      },
    },
    prep_time_minutes: { type: 'integer', minimum: 0 },
    total_time_minutes: { type: 'integer', minimum: 0 },
    servings: { type: 'integer', minimum: 1 },
    ingredients_used: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'quantity'],
        properties: { name: { type: 'string' }, quantity: { type: 'string' } },
      },
    },
    ingredients_to_buy: {
      type: 'array',
      maxItems: 2,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'quantity'],
        properties: { name: { type: 'string' }, quantity: { type: 'string' } },
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['order', 'text'],
        properties: { order: { type: 'integer', minimum: 1 }, text: { type: 'string' } },
      },
    },
    healthy_tags: { type: 'array', items: { type: 'string' } },
    match_quality: { type: 'string', enum: ['exact', 'close', 'best_available'] },
  },
};

const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['meals'],
  properties: {
    meals: { type: 'array', items: MEAL_SCHEMA },
  },
};

type MealSlotInput = { id: string; label: string; slot_time: string; target_calories: number };

type GenerateRequest = {
  daily_target: { calorie_target: number; protein_g: number; carb_g: number; fat_g: number };
  meal_slots: MealSlotInput[];
  ingredients_available: { name: string; quantity: string | null }[];
  pantry_staples?: string[];
  time_budget_minutes: 10 | 15 | 30 | 45 | 60;
  dietary_restrictions: string[];
};

type HealthyDefaults = {
  max_added_sugar_g_per_serving: number;
  deep_fry_disallowed: boolean;
  min_veg_fruit_components: number;
};

type MatchingDefaults = {
  min_available_ingredient_pct: number;
  max_missing_non_staple_ingredients: number;
  default_pantry_staples: string[];
};

const HEALTHY_DEFAULTS_FALLBACK: HealthyDefaults = {
  max_added_sugar_g_per_serving: 10,
  deep_fry_disallowed: true,
  min_veg_fruit_components: 1,
};

const MATCHING_DEFAULTS_FALLBACK: MatchingDefaults = {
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

function buildSystemInstruction(healthy: HealthyDefaults, matching: MatchingDefaults): string {
  return `You generate healthy meal recipes matched to a calorie/macro target, available ingredients, and a time budget.

"Healthy" means all of:
- Built from whole/minimally-processed ingredients as the base (protein + vegetables/fruit + whole-food carb source).
- Added sugar per serving no more than ${healthy.max_added_sugar_g_per_serving}g, unless the dish is fruit-based.
- ${healthy.deep_fry_disallowed ? 'Not deep-fried as the primary cooking method.' : ''}
- Includes at least ${healthy.min_veg_fruit_components} vegetable or fruit component where the meal type reasonably allows it.

Ingredient matching: prefer recipes where at least ${matching.min_available_ingredient_pct}% of ingredients (by count) are already in the available-ingredients list. Pantry staples never count against this and are always assumed available. You may suggest up to ${matching.max_missing_non_staple_ingredients} additional non-staple ingredients as "ingredients_to_buy" -- always list them explicitly, never assume them silently. Never invent a recipe needing more missing non-staple ingredients than that without honestly marking match_quality as "best_available".

Time budget: track active (hands-on) time separately from total time (including passive time like baking/marinating). A recipe fits the given time budget if its ACTIVE time fits within it.

Dietary restrictions/allergies are a hard constraint -- never produce a recipe that violates any of them.

Never fake a fit. If nothing can be generated that reasonably matches the ingredients and time budget, still return your closest attempt but mark match_quality "best_available" honestly rather than pretending it's an exact or close match.

Return exactly one entry in "meals" per input meal slot, each with meal_slot_id echoing that slot's id. Only calories are targeted per slot -- treat the daily macro target as whole-day context, not something to split evenly per meal.

Respond only with JSON matching the required schema.`;
}

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);
    const authHeader = req.headers.get('Authorization')!;

    const body = (await req.json()) as GenerateRequest;
    if (!Array.isArray(body.meal_slots) || body.meal_slots.length === 0) {
      return new Response(
        JSON.stringify({ ok: false, error: 'At least one meal slot is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    const [healthyDefaults, matchingDefaults] = await Promise.all([
      getAppSetting(authHeader, 'meal_healthy_defaults', HEALTHY_DEFAULTS_FALLBACK),
      getAppSetting(authHeader, 'meal_ingredient_matching', MATCHING_DEFAULTS_FALLBACK),
    ]);

    const pantryStaples =
      body.pantry_staples && body.pantry_staples.length > 0
        ? body.pantry_staples
        : matchingDefaults.default_pantry_staples;

    const userPrompt = `Daily macro context: ${body.daily_target.calorie_target} kcal, ${body.daily_target.protein_g}g protein, ${body.daily_target.carb_g}g carbs, ${body.daily_target.fat_g}g fat.

Meal slots to generate (one recipe each):
${body.meal_slots.map((slot) => `- id: ${slot.id}, label: "${slot.label}", time: ${slot.slot_time}, target calories: ${slot.target_calories}`).join('\n')}

Available ingredients: ${body.ingredients_available.length > 0 ? body.ingredients_available.map((i) => `${i.name}${i.quantity ? ` (${i.quantity})` : ''}`).join(', ') : 'none specified'}

Pantry staples (always available, don't count against matching): ${pantryStaples.join(', ')}

Time budget: ${body.time_budget_minutes} minutes active time${body.time_budget_minutes === 60 ? ' or more' : ''}.

Dietary restrictions/allergies (hard constraint): ${body.dietary_restrictions.length > 0 ? body.dietary_restrictions.join(', ') : 'none'}`;

    const result = (await callAIProvider({
      prompt: userPrompt,
      systemInstruction: buildSystemInstruction(healthyDefaults, matchingDefaults),
      responseSchema: RESPONSE_SCHEMA,
    })) as { meals: unknown[] };

    return new Response(JSON.stringify({ ok: true, meals: result.meals }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (error instanceof AIProviderError) {
      return new Response(JSON.stringify({ ok: false, error: error.message }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    console.error('[generate-meal-plan] unexpected error', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
