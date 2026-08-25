// Real implementation, per .claude/skills/workout-programming-rules. Handles
// both first-time routine generation and check-in adjustments through the
// same request/response shape -- checkin_context being present or absent is
// the only branch. Only strength exercises are programmed here; the skill
// has no cardio-placement rules, so cardio stays a manual plan addition
// (already supported by the Phase 3 plan editor).

import { createClient } from 'npm:@supabase/supabase-js@2';
import { getAuthedUser, AuthError } from '../_shared/auth.ts';
import { callAIProvider, AIProviderError } from '../_shared/ai-provider.ts';
import { getAppSetting } from '../_shared/app-settings.ts';
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';

type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
type PrimaryGoal = 'fat_loss' | 'maintenance' | 'muscle_gain' | 'strength' | 'general_fitness';
type SplitType = 'full_body' | 'upper_lower' | 'push_pull_legs' | 'custom';

type CheckinContext = {
  current_plan: {
    exercise_name: string;
    target_sets: number | null;
    target_reps_min: number | null;
    target_reps_max: number | null;
  }[];
  performance_summary: {
    exercise_name: string;
    target_reps_max: number | null;
    ready_to_progress: boolean;
  }[];
  sessions_expected: number;
  sessions_logged: number;
  reported_fatigue_level: 'low' | 'moderate' | 'high';
  weight_trend: { previous_kg: number; current_kg: number } | null;
};

type GenerateRequest = {
  training_days_per_week: number;
  session_length_minutes: number;
  experience_level: ExperienceLevel;
  primary_goal: PrimaryGoal;
  injuries_limitations: string[];
  equipment_available: string[];
  suggested_split_type: SplitType;
  checkin_context?: CheckinContext;
};

type AICoachDefaults = {
  volume_landmarks_sets_per_week: Record<ExperienceLevel, { min: number; max: number }>;
  deload_cadence_weeks: { min: number; max: number };
  session_length_buffer_minutes: number;
  minutes_per_exercise: number;
  min_exercise_pool_size: number;
  min_muscle_groups_covered: number;
};

// Back-office-editable via settings/admin/ai-coach-defaults.tsx -- these
// values match the seeded app_settings row exactly, used only if that row
// is missing/inactive.
const AI_COACH_DEFAULTS_FALLBACK: AICoachDefaults = {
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

const SPLIT_TYPES: SplitType[] = ['full_body', 'upper_lower', 'push_pull_legs', 'custom'];
const ADJUSTMENT_TYPES = ['initial', 'progress', 'hold', 'deload', 'reduce'];

// NOTE: deliberately no `maximum` here -- Gemini's structured-output schema
// rejects it outright with a bare "Request contains an invalid argument"
// (INVALID_ARGUMENT) error, unlike `minimum`/`minLength`/`minItems`/
// `maxItems`, which are all already proven working elsewhere in this app's
// schemas. Absurd values (e.g. a set count in the thousands) are clamped in
// code after the response comes back instead -- see clampGeneratedDays().
const EXERCISE_PROPERTIES = {
  exercise_id: { type: 'string' },
  exercise_name: { type: 'string' },
  exercise_order: { type: 'integer', minimum: 1 },
  target_sets: { type: 'integer', minimum: 1 },
  target_reps_min: { type: 'integer', minimum: 1 },
  target_reps_max: { type: 'integer', minimum: 1 },
  target_rest_seconds: { type: 'integer', minimum: 0 },
  substitution_note: { type: 'string' },
};

const MAX_SETS = 6;
const MAX_REPS = 30;
const MAX_REST_SECONDS = 300;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

type GeneratedExercise = {
  exercise_id: string;
  exercise_name: string;
  exercise_order: number;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_rest_seconds: number;
  substitution_note?: string;
};
type GeneratedDay = { exercises: GeneratedExercise[] };

type AvailableExercise = { id: string; name: string };

// Post-hoc safety net: bounds every numeric field to a plausible
// strength-training range, fixes an inverted rep range, and fills any day
// the model left empty with a fallback exercise (round-robin from the
// available pool) rather than shipping a visibly blank day -- the schema no
// longer guarantees a non-empty list (see buildResponseSchema), so this is
// the backstop instead.
function clampGeneratedDays(
  days: GeneratedDay[],
  availableExercises: AvailableExercise[],
): GeneratedDay[] {
  return days.map((day, dayIndex) => {
    const exercises =
      day.exercises.length > 0
        ? day.exercises
        : [
            {
              exercise_id: availableExercises[dayIndex % availableExercises.length].id,
              exercise_name: availableExercises[dayIndex % availableExercises.length].name,
              exercise_order: 1,
              target_sets: 3,
              target_reps_min: 8,
              target_reps_max: 12,
              target_rest_seconds: 90,
            },
          ];
    return {
      exercises: exercises.map((exercise, index) => {
        const repsMin = clamp(exercise.target_reps_min, 1, MAX_REPS);
        const repsMax = clamp(exercise.target_reps_max, 1, MAX_REPS);
        return {
          ...exercise,
          exercise_order: index + 1,
          target_sets: clamp(exercise.target_sets, 1, MAX_SETS),
          target_reps_min: Math.min(repsMin, repsMax),
          target_reps_max: Math.max(repsMin, repsMax),
          target_rest_seconds: clamp(exercise.target_rest_seconds, 0, MAX_REST_SECONDS),
        };
      }),
    };
  });
}

// NOTE: deliberately no minItems/maxItems on the inner "exercises" array --
// only the identical construct on the outer "days" array has ever been part
// of an actual successful Gemini call. This one was added alongside the
// `maximum` keyword that caused a confirmed hard 400, was never itself
// verified working (quota ran out before a real test), and a second 400
// with the exact same generic "invalid argument" message showed up after
// removing only `maximum`. Rather than guess again, this drops back to the
// smallest schema that has a proven-successful precedent; a non-empty,
// session-length-appropriate exercise list per day is enforced by the
// prompt instead (buildProgrammingRules below), same as every other
// judgment call the model already has to make.
function buildResponseSchema(daysPerWeek: number, exerciseIds: string[]) {
  return {
    type: 'object',
    required: ['split_type', 'adjustment_type', 'reasoning', 'days'],
    properties: {
      split_type: { type: 'string', enum: SPLIT_TYPES },
      adjustment_type: { type: 'string', enum: ADJUSTMENT_TYPES },
      reasoning: { type: 'string', minLength: 1 },
      days: {
        type: 'array',
        minItems: daysPerWeek,
        maxItems: daysPerWeek,
        items: {
          type: 'object',
          required: ['exercises'],
          properties: {
            exercises: {
              type: 'array',
              items: {
                type: 'object',
                required: [
                  'exercise_id',
                  'exercise_name',
                  'exercise_order',
                  'target_sets',
                  'target_reps_min',
                  'target_reps_max',
                  'target_rest_seconds',
                ],
                properties: {
                  ...EXERCISE_PROPERTIES,
                  exercise_id: { type: 'string', enum: exerciseIds },
                },
              },
            },
          },
        },
      },
    },
  };
}

// The qualitative rules (split selection, substitution, injury handling)
// stay as fixed prompt text -- they aren't form-able numeric knobs per
// admin-backoffice-ux's "only expose proper form controls" rule. Only the
// numbers come from the back-office-editable AICoachDefaults.
function buildProgrammingRules(defaults: AICoachDefaults): string {
  const volume = defaults.volume_landmarks_sets_per_week;
  return `You are an evidence-based strength-training coach generating or adjusting a workout routine. Follow these rules exactly (they are not medical advice; always let a user-flagged injury or limitation override any rule below):

Split selection by frequency: 2-3 days/week -> full body each session. 4 days -> upper/lower. 5 days -> upper/lower plus one full body, or push/pull/legs plus two. 6 days -> push/pull/legs repeated twice. Bias toward simpler splits (full body) for beginners regardless of available days.

Session length -> exercise count: usable_minutes = session_minutes - ${defaults.session_length_buffer_minutes} (warm-up/cool-down). Each exercise takes about ${defaults.minutes_per_exercise} minutes including working sets and rest. exercise_count is roughly usable_minutes / ${defaults.minutes_per_exercise}, adjusted down slightly for compound-heavy sessions and up slightly for isolation-heavy sessions.

Weekly volume landmarks (working sets per muscle group per week): beginner (<1 year) ${volume.beginner.min}-${volume.beginner.max}, intermediate (1-3 years) ${volume.intermediate.min}-${volume.intermediate.max}, advanced (3+ years) ${volume.advanced.min}-${volume.advanced.max}. Treat these as ranges -- start new users near the bottom and increase over time, never immediately at the top.

Progressive overload: only increase weight or reps when all prescribed sets hit the top of the target rep range with good form for two consecutive sessions. Never increase load based on a single good session.

Deload cadence: program a deload (~40-50% volume reduction, same or lighter weight) every ${defaults.deload_cadence_weeks.min}-${defaults.deload_cadence_weeks.max} weeks of progressive loading, or immediately if performance has regressed for 2 consecutive sessions.

Substitution logic: when equipment is unavailable or an injury is flagged, substitute an exercise training the same movement pattern and muscle group -- never simply drop a muscle group from the week. Explain any substitution briefly in that exercise's substitution_note.

Injury handling: exclude any movement that directly loads a flagged injury/limitation, substitute per the rule above, and note why. Never program through reported pain.

Only select exercises from the provided list of available exercise IDs -- these are already filtered to the user's available equipment. Return exactly training_days_per_week entries in "days", each holding an ordered, non-empty list of exercises (exercise_order starting at 1) with target_sets (1-${MAX_SETS}), target_reps_min and target_reps_max (1-${MAX_REPS}, min <= max), and target_rest_seconds (0-${MAX_REST_SECONDS}) set for every exercise (all are strength exercises). Reusing the same exercise on multiple days is fine when the available list is small, but never inflate target_sets, target_reps, or exercise_order beyond realistic single-exercise values to compensate for limited exercise variety -- it is fine and expected for a muscle group to fall short of the volume landmark when few exercises are available for it. Respond only with JSON matching the required schema.`;
}

const CHECKIN_RULES = `\n\nThis is a periodic check-in, not a first-time generation. Compare the current plan and the logged-performance summary below against the rules above, then set adjustment_type to exactly one of:
- "progress": most/all exercises are ready_to_progress (hit the top of their rep range for 2 consecutive sessions) and fatigue/missed-sessions are low -- increase reps toward or past the top of range, or add a small amount of volume, per the overload rule.
- "hold": mixed or insufficient signal -- repeat the same prescription as-is.
- "deload": performance has regressed, fatigue is high, or the plan has been running long enough that a scheduled deload is due -- reduce volume ~40-50% at the same or lighter target.
- "reduce": many sessions were missed or fatigue is consistently high -- reduce volume and/or the number of training days.
Always explain the reasoning behind the chosen adjustment_type in the "reasoning" field -- never change the plan silently.`;

Deno.serve(async (req) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    await getAuthedUser(req);
    const authHeader = req.headers.get('Authorization')!;

    const body = (await req.json()) as GenerateRequest;
    if (!body.training_days_per_week || !Array.isArray(body.equipment_available)) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'training_days_per_week and equipment_available are required',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const aiCoachDefaults = await getAppSetting(
      authHeader,
      'ai_coach_programming_defaults',
      AI_COACH_DEFAULTS_FALLBACK,
    );

    const { data: exercises, error: exercisesError } = await supabase
      .from('exercises')
      .select('id, name, muscle_group, equipment')
      .eq('is_active', true)
      .eq('is_cardio', false);
    if (exercisesError) throw exercisesError;

    const equipmentSet = new Set(body.equipment_available);
    const availableExercises = (exercises ?? []).filter((exercise) =>
      (exercise.equipment as string[]).some((item) => equipmentSet.has(item)),
    );
    const musclesCovered = new Set(availableExercises.map((exercise) => exercise.muscle_group));
    // Below this, there isn't enough real exercise variety to build a sane
    // multi-day split -- forcing the model to fit real muscle-group
    // coverage out of a handful of exercises is exactly what produced empty
    // days and absurd set/rep numbers before. Fail clearly instead.
    if (
      availableExercises.length < aiCoachDefaults.min_exercise_pool_size ||
      musclesCovered.size < aiCoachDefaults.min_muscle_groups_covered
    ) {
      return new Response(
        JSON.stringify({
          ok: false,
          error:
            'Not enough exercises match your selected equipment to build a full routine. Please select more equipment in your coach profile.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
    const exerciseIds = availableExercises.map((exercise) => exercise.id);

    const exerciseCatalog = availableExercises
      .map(
        (exercise) =>
          `- id: ${exercise.id}, name: "${exercise.name}", muscle group: ${exercise.muscle_group}, equipment: ${(exercise.equipment as string[]).join('/')}`,
      )
      .join('\n');

    let userPrompt = `Training days/week: ${body.training_days_per_week} (suggested split: ${body.suggested_split_type})
Session length: ${body.session_length_minutes} minutes
Experience level: ${body.experience_level}
Primary goal: ${body.primary_goal}
Injuries/limitations: ${body.injuries_limitations.length > 0 ? body.injuries_limitations.join(', ') : 'none reported'}
Equipment available: ${body.equipment_available.join(', ')}

Available exercises (choose exercise_id only from this list):
${exerciseCatalog}`;

    if (body.checkin_context) {
      const ctx = body.checkin_context;
      userPrompt += `\n\nCurrent plan:\n${ctx.current_plan.map((e) => `- ${e.exercise_name}: ${e.target_sets ?? '?'} sets x ${e.target_reps_min ?? '?'}-${e.target_reps_max ?? '?'} reps`).join('\n')}

Logged-performance summary since last check-in:
${ctx.performance_summary.map((p) => `- ${p.exercise_name}: target top of range ${p.target_reps_max ?? 'n/a'}, ready to progress: ${p.ready_to_progress}`).join('\n')}

Sessions expected since last check-in: ${ctx.sessions_expected}. Sessions actually logged: ${ctx.sessions_logged}.
Reported fatigue level: ${ctx.reported_fatigue_level}.
${ctx.weight_trend ? `Weight trend: ${ctx.weight_trend.previous_kg}kg -> ${ctx.weight_trend.current_kg}kg (supporting context only, not a rule input).` : ''}`;
    } else {
      userPrompt += `\n\nThis is a first-time routine generation -- set adjustment_type to "initial".`;
    }

    const systemInstruction =
      buildProgrammingRules(aiCoachDefaults) + (body.checkin_context ? CHECKIN_RULES : '');

    const result = (await callAIProvider({
      prompt: userPrompt,
      systemInstruction,
      responseSchema: buildResponseSchema(body.training_days_per_week, exerciseIds),
    })) as {
      split_type: SplitType;
      adjustment_type: string;
      reasoning: string;
      days: GeneratedDay[];
    };

    return new Response(
      JSON.stringify({
        ok: true,
        ...result,
        days: clampGeneratedDays(result.days, availableExercises),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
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
    console.error('[generate-workout-routine] unexpected error', error);
    return new Response(
      JSON.stringify({
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
