import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { TablesUpdate } from '@/types/database.types';

// Optional targetUserId defaults to the caller's own id -- lets a coach
// read a client's profile (calorie/macro targets) to build a matched meal
// plan for them. Coaches only ever get SELECT here (see migration
// 20260825124747_coach_access_grants.sql) -- useUpdateProfile stays
// self-only, a coach can't edit a client's other profile fields.
export function useProfile(targetUserId?: string) {
  const { session } = useSession();
  const userId = targetUserId ?? session?.user.id;

  return useQuery({
    queryKey: queryKeys.profile(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId!)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: TablesUpdate<'profiles'>) => {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId!)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      }
    },
  });
}
