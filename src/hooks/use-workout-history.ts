import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { getNWeeksAgoISO, getTodayISO, getWeekStartISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import {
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
        .select('logged_at')
        .eq('user_id', userId!)
        .gte('logged_at', getNWeeksAgoISO(weeks));
      if (error) throw error;
      return computeWeeklyVolume(data, weeks, getWeekStartISO, getTodayISO());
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
        .eq('user_id', userId!);
      if (error) throw error;
      return computePersonalRecords(
        data.map((log) => ({
          exercise_id: log.exercise_id,
          exercise_name: log.exercise?.name ?? 'Unknown exercise',
          weight_kg: log.weight_kg,
          reps: log.reps,
          logged_at: log.logged_at,
        })),
      );
    },
  });
}

export function useReadyToProgress(input: {
  workoutPlanExerciseId: string | undefined;
  targetRepsMax: number;
  excludeSessionId?: string;
}) {
  return useQuery({
    queryKey: queryKeys.readyToProgress(input.workoutPlanExerciseId ?? '', input.excludeSessionId),
    enabled: !!input.workoutPlanExerciseId,
    queryFn: async () => {
      let query = supabase
        .from('exercise_logs')
        .select('workout_session_id, reps, logged_at')
        .eq('workout_plan_exercise_id', input.workoutPlanExerciseId!);
      if (input.excludeSessionId) {
        query = query.neq('workout_session_id', input.excludeSessionId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return computeReadyToProgress(data, input.targetRepsMax);
    },
  });
}
