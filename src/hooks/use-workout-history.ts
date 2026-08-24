import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { daysBetween, getWeekStartISO } from '@/lib/date';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import {
  computePersonalRecords,
  computeRangeSummary,
  computeReadyToProgress,
} from '@/lib/workout-progress';

export function useWorkoutLogsInRange(startISO: string, endISO: string) {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.workoutLogsRange(userId ?? '', startISO, endISO),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercise_logs')
        .select('logged_at, reps, duration_seconds')
        .eq('user_id', userId!)
        .gte('logged_at', `${startISO}T00:00:00`)
        .lt('logged_at', `${endISO}T23:59:59.999`);
      if (error) throw error;
      return computeRangeSummary(
        data,
        startISO,
        endISO,
        daysBetween(startISO, endISO),
        getWeekStartISO,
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
