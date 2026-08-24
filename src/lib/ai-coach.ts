// Deterministic AI-coach helpers -- no AI call, no I/O, same spirit as
// workout-plan.ts and nutrition.ts. The actual routine generation/adjustment
// intelligence lives in the generate-workout-routine Edge Function, per
// .claude/skills/workout-programming-rules.

import { daysBetween } from '@/lib/date';
import type { TablesInsert } from '@/types/database.types';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type PrimaryGoal =
  'fat_loss' | 'maintenance' | 'muscle_gain' | 'strength' | 'general_fitness';
export type FatigueLevel = 'low' | 'moderate' | 'high';

export const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner (<1 year training)' },
  { value: 'intermediate', label: 'Intermediate (1-3 years)' },
  { value: 'advanced', label: 'Advanced (3+ years)' },
];

export const PRIMARY_GOALS: { value: PrimaryGoal; label: string }[] = [
  { value: 'fat_loss', label: 'Fat loss' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'muscle_gain', label: 'Muscle gain' },
  { value: 'strength', label: 'Strength' },
  { value: 'general_fitness', label: 'General fitness' },
];

export const FATIGUE_LEVELS: { value: FatigueLevel; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
];

// The exact vocabulary already used across exercises.equipment (confirmed
// live via `supabase db query --linked`), so an onboarding selection maps
// 1:1 to what the routine generator can filter exercises on.
export const EQUIPMENT_OPTIONS = [
  'assisted pull-up machine',
  'barbell',
  'bench',
  'bicycle',
  'bodyweight',
  'cable machine',
  'dumbbell',
  'elliptical machine',
  'jump rope',
  'kettlebell',
  'machine',
  'none',
  'pool',
  'pull-up bar',
  'rowing machine',
  'squat rack',
  'stair climber',
  'stationary bike',
  'treadmill',
] as const;

export function formatEquipmentLabel(equipment: string): string {
  return equipment.replace(/\b\w/g, (char) => char.toUpperCase());
}

// The skill's split-selection table only covers 2-6 days/week (favoring
// simpler splits for beginners) -- offered as onboarding choices directly.
export const TRAINING_DAYS_OPTIONS = [2, 3, 4, 5, 6] as const;

export type SessionsSummary = {
  sessionsExpected: number;
  sessionsLogged: number;
  missedSessions: number;
};

// Check-in's missed-sessions math: how many sessions should have happened
// between the reference date (plan start, or the last check-in) and today,
// vs how many were actually logged against this plan.
export function computeSessionsSummary(
  daysPerWeek: number,
  sessionsLogged: number,
  referenceDateISO: string,
  todayISO: string,
): SessionsSummary {
  const weeksElapsed = Math.max(1, daysBetween(referenceDateISO, todayISO) / 7);
  const sessionsExpected = Math.round(daysPerWeek * weeksElapsed);
  return {
    sessionsExpected,
    sessionsLogged,
    missedSessions: Math.max(0, sessionsExpected - sessionsLogged),
  };
}

export type GeneratedExercise = {
  exercise_id: string;
  exercise_name: string;
  exercise_order: number;
  target_sets?: number;
  target_reps_min?: number;
  target_reps_max?: number;
  target_rest_seconds?: number;
  target_duration_seconds?: number;
  target_distance_km?: number;
  substitution_note?: string;
};

export type GeneratedDay = { exercises: GeneratedExercise[] };

// Zips the AI response's per-day exercise lists against the already-created
// workout_plan_days rows (same order/length) into insertable rows. Shared by
// both the first-generation and check-in accept flows. user_id is added by
// useCreatePlanExercises, not here.
export function buildPlanExerciseInserts(
  days: GeneratedDay[],
  planDays: { id: string }[],
): Omit<TablesInsert<'workout_plan_exercises'>, 'user_id'>[] {
  return days.flatMap((day, index) =>
    day.exercises.map((exercise) => ({
      workout_plan_day_id: planDays[index].id,
      exercise_id: exercise.exercise_id,
      exercise_order: exercise.exercise_order,
      target_sets: exercise.target_sets ?? null,
      target_reps_min: exercise.target_reps_min ?? null,
      target_reps_max: exercise.target_reps_max ?? null,
      target_rest_seconds: exercise.target_rest_seconds ?? null,
      target_duration_seconds: exercise.target_duration_seconds ?? null,
      target_distance_km: exercise.target_distance_km ?? null,
      notes: exercise.substitution_note ?? null,
    })),
  );
}
