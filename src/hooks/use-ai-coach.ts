import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { computeSessionsSummary } from '@/lib/ai-coach';
import { getTodayISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import { computeReadyToProgress } from '@/lib/workout-progress';
import type { TablesInsert } from '@/types/database.types';

export function useAICoachProfile() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.aiCoachProfile(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_coach_profile')
        .select('*')
        .eq('user_id', userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpsertAICoachProfile() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<TablesInsert<'ai_coach_profile'>, 'user_id'>) => {
      const { data, error } = await supabase
        .from('ai_coach_profile')
        .upsert({ ...input, user_id: userId! }, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.aiCoachProfile(userId) });
      }
    },
  });
}

export function useAICoachCheckins() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.aiCoachCheckins(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_coach_checkins')
        .select('*')
        .eq('user_id', userId!)
        .order('checkin_date', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateCheckin() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<TablesInsert<'ai_coach_checkins'>, 'user_id'>) => {
      const { data, error } = await supabase
        .from('ai_coach_checkins')
        .insert({ ...input, user_id: userId! })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.aiCoachCheckins(userId) });
      }
    },
  });
}

type PlanExerciseForCheckin = {
  id: string;
  target_reps_max: number | null;
  exercise: { name: string } | null;
};

// Auto-computes the check-in's real signals -- missed sessions and
// per-exercise progressive-overload readiness -- from actual logged data,
// so the user never has to self-report or count anything by hand.
export function useCheckinContext(input: {
  planId: string | undefined;
  planDayIds: string[] | undefined;
  daysPerWeek: number | undefined;
  planExercises: PlanExerciseForCheckin[] | undefined;
  referenceDateISO: string | undefined;
}) {
  const { session } = useSession();
  const userId = session?.user.id;
  const ready =
    !!input.planId && !!input.planDayIds && !!input.planExercises && !!input.referenceDateISO;

  return useQuery({
    queryKey: queryKeys.checkinContext(input.planId ?? ''),
    enabled: !!userId && ready,
    queryFn: async () => {
      const referenceDateISO = input.referenceDateISO!.slice(0, 10);
      const planExerciseIds = input.planExercises!.map((pe) => pe.id);

      const [{ data: logs, error: logsError }, { data: sessions, error: sessionsError }] =
        await Promise.all([
          supabase
            .from('exercise_logs')
            .select('workout_plan_exercise_id, reps, logged_at, workout_session_id')
            .eq('user_id', userId!)
            .in('workout_plan_exercise_id', planExerciseIds)
            .not('reps', 'is', null)
            .gte('logged_at', `${referenceDateISO}T00:00:00`),
          supabase
            .from('workout_sessions')
            .select('id')
            .eq('user_id', userId!)
            .in('workout_plan_day_id', input.planDayIds!)
            .gte('started_at', `${referenceDateISO}T00:00:00`),
        ]);
      if (logsError) throw logsError;
      if (sessionsError) throw sessionsError;

      const performanceSummary = input.planExercises!.map((planExercise) => {
        const exerciseLogs = (logs ?? [])
          .filter((log) => log.workout_plan_exercise_id === planExercise.id)
          .map((log) => ({
            workout_session_id: log.workout_session_id,
            reps: log.reps!,
            logged_at: log.logged_at,
          }));
        return {
          exercise_name: planExercise.exercise?.name ?? 'Unknown exercise',
          target_reps_max: planExercise.target_reps_max,
          ready_to_progress:
            planExercise.target_reps_max != null &&
            computeReadyToProgress(exerciseLogs, planExercise.target_reps_max),
        };
      });

      const sessionsSummary = computeSessionsSummary(
        input.daysPerWeek!,
        sessions?.length ?? 0,
        referenceDateISO,
        getTodayISO(),
      );

      return { performanceSummary, ...sessionsSummary };
    },
  });
}
