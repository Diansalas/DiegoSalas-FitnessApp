import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys, type ExerciseFilters } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';

export function useExercises(filters: ExerciseFilters = {}) {
  const { session } = useSession();

  return useQuery({
    queryKey: queryKeys.exercises.list(filters),
    enabled: !!session,
    queryFn: async () => {
      let query = supabase
        .from('exercises')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });
      if (filters.muscleGroup) {
        query = query.eq('muscle_group', filters.muscleGroup);
      }
      if (filters.isCardio !== undefined) {
        query = query.eq('is_cardio', filters.isCardio);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useExercise(exerciseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.exercises.detail(exerciseId ?? ''),
    enabled: !!exerciseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercises')
        .select('*, substitute:exercises!exercises_substitute_exercise_id_fkey(*)')
        .eq('id', exerciseId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}
