import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';

import { useSession } from '@/context/session-context';
import { getTodayISO } from '@/lib/date';
import {
  OFFLINE_MUTATION_KEYS,
  type FinishSessionInput,
  type LogSetInput,
  type StartSessionInput,
} from '@/lib/offline-mutations';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';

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

// Starting a workout is the mutation that most needs to work with zero
// signal (walking into a gym with no bars, not just losing signal
// mid-workout) -- the session id is generated client-side so navigation to
// the session screen never has to wait on a network round trip, and
// onMutate seeds the cache so that screen renders immediately instead of
// racing a fetch that may be queued for later.
export function useStartWorkoutSession() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: OFFLINE_MUTATION_KEYS.startSession,
    onMutate: (input: StartSessionInput) => {
      if (!userId) return;
      const activePlan = queryClient.getQueryData<{
        workout_plan_days: Tables<'workout_plan_days'>[];
      }>(queryKeys.activeWorkoutPlan(userId));
      const planDay =
        activePlan?.workout_plan_days.find((day) => day.id === input.workoutPlanDayId) ?? null;

      const optimisticSession = {
        id: input.id,
        user_id: userId,
        workout_plan_day_id: input.workoutPlanDayId,
        started_at: input.startedAt,
        completed_at: null,
        notes: null,
        created_at: input.startedAt,
        updated_at: input.startedAt,
        exercise_logs: [] as Tables<'exercise_logs'>[],
        workout_plan_day: planDay,
      };
      queryClient.setQueryData(queryKeys.workoutSession(input.id), optimisticSession);
      queryClient.setQueryData(queryKeys.todaysWorkoutSession(userId, getTodayISO()), {
        id: input.id,
        user_id: userId,
        workout_plan_day_id: input.workoutPlanDayId,
        started_at: input.startedAt,
        completed_at: null,
        notes: null,
        created_at: input.startedAt,
        updated_at: input.startedAt,
      });
    },
  });

  // Returns the session id synchronously (not a Promise) -- callers
  // navigate to the session screen with it immediately rather than
  // awaiting a network round trip that may be paused until back online.
  function start(workoutPlanDayId: string | null): string {
    const id = Crypto.randomUUID();
    const startedAt = new Date().toISOString();
    mutation.mutate({ id, workoutPlanDayId, startedAt });
    return id;
  }

  return { ...mutation, start };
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

type LogSetVariables = Omit<LogSetInput, 'id' | 'loggedAt'>;

export function useLogSet() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: OFFLINE_MUTATION_KEYS.logSet,
    onMutate: (input: LogSetInput) => {
      const queryKey = queryKeys.workoutSession(input.workoutSessionId);
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(
        queryKey,
        (
          current:
            | {
                user_id: string;
                exercise_logs: (Tables<'exercise_logs'> & { exercise: unknown })[];
              }
            | undefined,
        ) => {
          if (!current) return current;
          const optimisticLog = {
            id: input.id,
            user_id: current.user_id,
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
            created_at: input.loggedAt,
            updated_at: input.loggedAt,
            exercise: input.exercise,
          };
          return { ...current, exercise_logs: [...current.exercise_logs, optimisticLog] };
        },
      );
      return { previous, queryKey };
    },
    onError: (_error, _input, context) => {
      if (context) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
  });

  return {
    ...mutation,
    mutateAsync: (input: LogSetVariables) =>
      mutation.mutateAsync({
        ...input,
        id: Crypto.randomUUID(),
        loggedAt: new Date().toISOString(),
      }),
    mutate: (input: LogSetVariables) =>
      mutation.mutate({ ...input, id: Crypto.randomUUID(), loggedAt: new Date().toISOString() }),
  };
}

export function useFinishWorkoutSession() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: OFFLINE_MUTATION_KEYS.finishSession,
    onMutate: (input: FinishSessionInput) => {
      const sessionQueryKey = queryKeys.workoutSession(input.sessionId);
      queryClient.setQueryData(
        sessionQueryKey,
        (current: { completed_at: string | null } | undefined) =>
          current ? { ...current, completed_at: input.completedAt } : current,
      );
      if (userId) {
        const todayQueryKey = queryKeys.todaysWorkoutSession(userId, getTodayISO());
        queryClient.setQueryData(
          todayQueryKey,
          (current: { completed_at: string | null } | undefined) =>
            current ? { ...current, completed_at: input.completedAt } : current,
        );
      }
    },
  });

  // Fire-and-forget + immediate navigation, same reasoning as
  // useStartWorkoutSession.start(): finishing a workout shouldn't hang the
  // UI waiting on a network round trip that may be queued for later.
  function finish(sessionId: string) {
    mutation.mutate({ sessionId, completedAt: new Date().toISOString() });
  }

  return { ...mutation, finish };
}
