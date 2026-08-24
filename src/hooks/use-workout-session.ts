import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { getTodayISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';

export function useTodaysWorkoutSession() {
  const { session } = useSession();
  const userId = session?.user.id;
  const todayISO = getTodayISO();

  return useQuery({
    queryKey: queryKeys.todaysWorkoutSession(userId ?? '', todayISO),
    enabled: !!userId,
    queryFn: async () => {
      const startOfTodayLocal = new Date(`${todayISO}T00:00:00`).toISOString();
      const { data, error } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId!)
        .gte('started_at', startOfTodayLocal)
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useStartWorkoutSession() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (workoutPlanDayId: string | null) => {
      const { data, error } = await supabase
        .from('workout_sessions')
        .insert({ user_id: userId!, workout_plan_day_id: workoutPlanDayId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.todaysWorkoutSession(userId, getTodayISO()),
        });
      }
    },
  });
}

export function useWorkoutSession(sessionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.workoutSession(sessionId ?? ''),
    enabled: !!sessionId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workout_sessions')
        .select(
          '*, exercise_logs(*, exercise:exercises(*)), workout_plan_day:workout_plan_days(*, workout_plan_exercises(*, exercise:exercises(*)))',
        )
        .eq('id', sessionId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useLogSet() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      workoutSessionId: string;
      exerciseId: string;
      workoutPlanExerciseId: string | null;
      setNumber: number;
      // Strength sets provide reps+weightKg; cardio entries provide
      // durationSeconds (+ optional distanceKm) instead -- exercise_logs'
      // strength-or-cardio check constraint enforces one or the other.
      reps?: number;
      weightKg?: number;
      rpe?: number;
      durationSeconds?: number;
      distanceKm?: number;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('exercise_logs')
        .insert({
          user_id: userId!,
          workout_session_id: input.workoutSessionId,
          exercise_id: input.exerciseId,
          workout_plan_exercise_id: input.workoutPlanExerciseId,
          set_number: input.setNumber,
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
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.workoutSession(variables.workoutSessionId),
      });
    },
  });
}

export function useFinishWorkoutSession() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('workout_sessions')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', sessionId);
      if (error) throw error;
    },
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.workoutSession(sessionId) });
      if (userId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.todaysWorkoutSession(userId, getTodayISO()),
        });
      }
    },
  });
}
