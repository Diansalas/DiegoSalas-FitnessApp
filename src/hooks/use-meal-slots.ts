import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { TablesInsert, TablesUpdate } from '@/types/database.types';

// Optional targetUserId defaults to the caller's own id -- lets a coach
// read a client's meal times to build a matched meal plan for them.
export function useMealSlots(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;

  return useQuery({
    queryKey: queryKeys.mealSlots(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('meal_slots')
        .select('*')
        .eq('user_id', userId!)
        .eq('is_active', true)
        .order('slot_time', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateMealSlot() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<TablesInsert<'meal_slots'>, 'user_id'>) => {
      const { data, error } = await supabase
        .from('meal_slots')
        .insert({ ...input, user_id: userId! })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: queryKeys.mealSlots(userId) });
    },
  });
}

export function useUpdateMealSlot() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: TablesUpdate<'meal_slots'> }) => {
      const { data, error } = await supabase
        .from('meal_slots')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: queryKeys.mealSlots(userId) });
    },
  });
}

export function useDeleteMealSlot() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Soft-delete: meal_plan_entries.meal_slot_id is ON DELETE RESTRICT,
      // so a slot with planning history can't be hard-deleted anyway.
      const { error } = await supabase.from('meal_slots').update({ is_active: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      if (userId) queryClient.invalidateQueries({ queryKey: queryKeys.mealSlots(userId) });
    },
  });
}
