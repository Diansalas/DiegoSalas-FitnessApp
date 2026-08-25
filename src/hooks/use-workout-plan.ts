import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { generateDefaultPlanDays, type SplitType } from '@/lib/workout-plan';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';

// Every hook below takes an optional targetUserId, defaulting to the
// caller's own id -- this is what lets a coach's client-assignment screens
// reuse these exact hooks against a client instead of "self" (see
// src/app/(tabs)/settings/clients/*). Existing self-usage call sites are
// unaffected since the param is optional.

export function useActiveWorkoutPlan(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;

  return useQuery({
    queryKey: queryKeys.activeWorkoutPlan(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workout_plans')
        .select('*, workout_plan_days(*, workout_plan_exercises(*, exercise:exercises(*)))')
        .eq('user_id', userId!)
        .eq('is_active', true)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;

      // Sort defensively client-side -- nested foreignTable ordering two
      // levels deep isn't guaranteed by supabase-js, this is cheap and
      // correct either way.
      const days = [...data.workout_plan_days]
        .sort((a, b) => a.day_of_week - b.day_of_week)
        .map((day) => ({
          ...day,
          workout_plan_exercises: [...day.workout_plan_exercises].sort(
            (a, b) => a.exercise_order - b.exercise_order,
          ),
        }));

      return { ...data, workout_plan_days: days };
    },
  });
}

export function useCreateWorkoutPlan(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name: string;
      splitType: SplitType;
      daysPerWeek: number;
      source?: 'user_created' | 'ai_coach';
    }) => {
      const { data: plan, error: planError } = await supabase
        .from('workout_plans')
        .insert({
          user_id: userId!,
          name: input.name,
          split_type: input.splitType,
          days_per_week: input.daysPerWeek,
          source: input.source,
        })
        .select()
        .single();
      if (planError) throw planError;

      const defaultDays = generateDefaultPlanDays(input.splitType, input.daysPerWeek);
      const { data: days, error: daysError } = await supabase
        .from('workout_plan_days')
        .insert(
          defaultDays.map((day) => ({
            workout_plan_id: plan.id,
            user_id: userId!,
            day_of_week: day.day_of_week,
            label: day.label,
          })),
        )
        .select();
      if (daysError) throw daysError;

      return { plan, days };
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

export function useDeactivateActivePlan(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (planId: string) => {
      const { error } = await supabase
        .from('workout_plans')
        .update({ is_active: false })
        .eq('id', planId);
      if (error) throw error;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

// Bulk insert for the AI coach's generate/check-in accept flows -- one round
// trip for every exercise across every day, instead of one insert per row.
export function useCreatePlanExercises(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (rows: Omit<TablesInsert<'workout_plan_exercises'>, 'user_id'>[]) => {
      const { data, error } = await supabase
        .from('workout_plan_exercises')
        .insert(rows.map((row) => ({ ...row, user_id: userId! })))
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

export function useAddPlanExercise(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<TablesInsert<'workout_plan_exercises'>, 'user_id'>) => {
      const { data, error } = await supabase
        .from('workout_plan_exercises')
        .insert({ ...input, user_id: userId! })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

export function useUpdatePlanExercise(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: TablesUpdate<'workout_plan_exercises'>;
    }) => {
      const { data, error } = await supabase
        .from('workout_plan_exercises')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

export function useDeletePlanExercise(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // exercise_logs.workout_plan_exercise_id is ON DELETE SET NULL --
      // historical logs survive deletion of the prescription.
      const { error } = await supabase.from('workout_plan_exercises').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}

export function useSwapPlanExerciseOrder(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      exerciseA: { id: string; order: number };
      exerciseB: { id: string; order: number };
    }) => {
      // 3-step sentinel swap: exercise_order has both a > 0 check and a
      // unique(workout_plan_day_id, exercise_order) constraint, so a direct
      // 2-step swap would transiently collide.
      const SENTINEL = 9999;
      const { error: e1 } = await supabase
        .from('workout_plan_exercises')
        .update({ exercise_order: SENTINEL })
        .eq('id', input.exerciseA.id);
      if (e1) throw e1;

      const { error: e2 } = await supabase
        .from('workout_plan_exercises')
        .update({ exercise_order: input.exerciseA.order })
        .eq('id', input.exerciseB.id);
      if (e2) throw e2;

      const { error: e3 } = await supabase
        .from('workout_plan_exercises')
        .update({ exercise_order: input.exerciseB.order })
        .eq('id', input.exerciseA.id);
      if (e3) throw e3;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.activeWorkoutPlan(userId) });
      }
    },
  });
}
