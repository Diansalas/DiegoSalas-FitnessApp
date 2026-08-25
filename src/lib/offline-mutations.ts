// Registers the mutation functions for the three workout-logging mutations
// that need to survive going offline mid-workout (or even starting a
// workout with zero signal) -- see src/hooks/use-workout-session.ts for the
// hooks that use these, and src/app/_layout.tsx for where this gets called
// once at startup.
//
// A persisted, paused mutation resumes after a cold restart by looking up
// its mutationFn here by mutationKey -- a mutationFn trapped in a
// component's closure is lost when the app restarts. Each function below
// reads the current user directly from Supabase rather than the
// useSession() hook, since a resumed mutation can fire before any
// component has rendered. onSuccess (cache invalidation) lives here too,
// so it fires whether the mutation completed live or resumed after
// restart; onMutate (optimistic UI) lives in the hooks instead, since it
// only matters while a component is actually mounted to show it.

import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { getTodayISO } from '@/lib/date';
import type { Tables } from '@/types/database.types';

export const OFFLINE_MUTATION_KEYS = {
  startSession: ['workout', 'start-session'] as const,
  logSet: ['workout', 'log-set'] as const,
  finishSession: ['workout', 'finish-session'] as const,
};

async function getCurrentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Not signed in');
  return userId;
}

export type StartSessionInput = {
  id: string;
  workoutPlanDayId: string | null;
  startedAt: string;
};

export type LogSetInput = {
  id: string;
  workoutSessionId: string;
  exercise: Tables<'exercises'>;
  workoutPlanExerciseId: string | null;
  setNumber: number;
  loggedAt: string;
  reps?: number;
  weightKg?: number;
  rpe?: number;
  durationSeconds?: number;
  distanceKm?: number;
  notes?: string;
};

export type FinishSessionInput = {
  sessionId: string;
  completedAt: string;
};

export function registerOfflineMutationDefaults() {
  queryClient.setMutationDefaults(OFFLINE_MUTATION_KEYS.startSession, {
    mutationFn: async (input: StartSessionInput) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase
        .from('workout_sessions')
        .insert({
          id: input.id,
          user_id: userId,
          workout_plan_day_id: input.workoutPlanDayId,
          started_at: input.startedAt,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      const userId = await getCurrentUserId();
      queryClient.invalidateQueries({
        queryKey: queryKeys.todaysWorkoutSession(userId, getTodayISO()),
      });
    },
  });

  queryClient.setMutationDefaults(OFFLINE_MUTATION_KEYS.logSet, {
    mutationFn: async (input: LogSetInput) => {
      const userId = await getCurrentUserId();
      const { data, error } = await supabase
        .from('exercise_logs')
        .insert({
          id: input.id,
          user_id: userId,
          workout_session_id: input.workoutSessionId,
          exercise_id: input.exercise.id,
          workout_plan_exercise_id: input.workoutPlanExerciseId,
          set_number: input.setNumber,
          logged_at: input.loggedAt,
          reps: input.reps ?? null,
          weight_kg: input.weightKg ?? null,
          rpe: input.rpe ?? null,
          duration_seconds: input.durationSeconds ?? null,
          distance_km: input.distanceKm ?? null,
          notes: input.notes ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.workoutSession(input.workoutSessionId),
      });
    },
  });

  queryClient.setMutationDefaults(OFFLINE_MUTATION_KEYS.finishSession, {
    mutationFn: async (input: FinishSessionInput) => {
      const { error } = await supabase
        .from('workout_sessions')
        .update({ completed_at: input.completedAt })
        .eq('id', input.sessionId);
      if (error) throw error;
    },
    onSuccess: async (_data, input) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.workoutSession(input.sessionId) });
      const userId = await getCurrentUserId();
      queryClient.invalidateQueries({
        queryKey: queryKeys.todaysWorkoutSession(userId, getTodayISO()),
      });
    },
  });
}
