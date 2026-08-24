import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';

export function useLatestMeasurement() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.latestMeasurement(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('measurements')
        .select('*')
        .eq('user_id', userId!)
        .order('measured_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useAddMeasurement() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (weightKg: number) => {
      const { data, error } = await supabase
        .from('measurements')
        .insert({ user_id: userId!, weight_kg: weightKg })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.latestMeasurement(userId) });
      }
    },
  });
}

export function useMeasurements() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.measurements(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('measurements')
        .select('*')
        .eq('user_id', userId!)
        .order('measured_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useLogMeasurement() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      weightKg: number;
      bodyMeasurements?: Record<string, number>;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('measurements')
        .insert({
          user_id: userId!,
          weight_kg: input.weightKg,
          body_measurements: input.bodyMeasurements ?? null,
          notes: input.notes ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.measurements(userId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.latestMeasurement(userId) });
      }
    },
  });
}
