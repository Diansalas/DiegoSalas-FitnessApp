import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';

export function useLatestReviewedFridgeScan() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.latestReviewedFridgeScan(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fridge_scans')
        .select('*')
        .eq('user_id', userId!)
        .not('reviewed_at', 'is', null)
        .order('reviewed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useFridgeScan(scanId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.fridgeScan(scanId ?? ''),
    enabled: !!scanId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fridge_scans')
        .select('*')
        .eq('id', scanId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateFridgeScan() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useMutation({
    mutationFn: async (input: Omit<TablesInsert<'fridge_scans'>, 'user_id'>) => {
      const { data, error } = await supabase
        .from('fridge_scans')
        .insert({ ...input, user_id: userId! })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateFridgeScan() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: TablesUpdate<'fridge_scans'> }) => {
      const { data, error } = await supabase
        .from('fridge_scans')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.fridgeScan(data.id) });
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.latestReviewedFridgeScan(userId) });
      }
    },
  });
}
