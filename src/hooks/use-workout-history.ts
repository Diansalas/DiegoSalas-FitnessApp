import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { getNWeeksAgoISO, getTodayISO, getWeekStartISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import {
  computeCardioMinutes,
  computePersonalRecords,
  computeReadyToProgress,
  computeWeeklyVolume,
} from '@/lib/workout-progress';

export function useWeeklyVolume(weeks = 8) {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.weeklyVolume(userId ?? '', weeks),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_logs')
        .select('logged_at, reps')
        .eq('user_id', userId!)
        .gte('logged_at', getNWeeksAgoISO(weeks));
      if (error) throw error;
      // Cardio logs (reps null) don't count as "sets" -- see useCardioMinutes
      // for their own chart.
      const strengthLogs = data.filter((log) => log.reps != null);
      return computeWeeklyVolume(strengthLogs, weeks, getWeekStartISO, getTodayISO());
    },
  });
}

export function useCardioMinutes(weeks = 8) {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.cardioMinutes(userId ?? '', weeks),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_logs')
        .select('logged_at, duration_seconds')
        .eq('user_id', userId!)
        .not('duration_seconds', 'is', null)
        .gte('logged_at', getNWeeksAgoISO(weeks));
      if (error) throw error;
      return computeCardioMinutes(
        data.map((log) => ({ logged_at: log.logged_at, duration_seconds: log.duration_seconds! })),
        weeks,
        getWeekStartISO,
        getTodayISO(),
      );
    },
  });
}

export function usePersonalRecords() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.personalRecords(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_logs')
        .select('exercise_id, weight_kg, reps, logged_at, exercise:exercises(name)')
        .eq('user_id', userId!)
        .not('weight_kg', 'is', null)
        .not('reps', 'is', null);
      if (error) throw error;
      return computePersonalRecords(
        data.map((log) => ({
          exercise_id: log.exercise_id,
          exercise_name: log.exercise?.name ?? 'Unknown exercise',
          weight_kg: log.weight_kg!,
          reps: log.reps!,
          logged_at: log.logged_at,
        })),
      );
    },
  });
}

export function useReadyToProgress(input: {
  workoutPlanExerciseId: string | undefined;
  targetRepsMax: number | null;
  excludeSessionId?: string;
}) {
  return useQuery({
    queryKey: queryKeys.readyToProgress(input.workoutPlanExerciseId ?? '', input.excludeSessionId),
    enabled: !!input.workoutPlanExerciseId && input.targetRepsMax != null,
    queryFn: async () => {
      let query = supabase
        .from('exercise_logs')
        .select('workout_session_id, reps, logged_at')
        .eq('workout_plan_exercise_id', input.workoutPlanExerciseId!)
        .not('reps', 'is', null);
      if (input.excludeSessionId) {
        query = query.neq('workout_session_id', input.excludeSessionId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return computeReadyToProgress(
        data.map((log) => ({ ...log, reps: log.reps! })),
        input.targetRepsMax!,
      );
    },
  });
}
