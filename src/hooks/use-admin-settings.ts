import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';

// Generic versioned-settings hooks over app_settings, per its schema
// comment: "revert" = insert a new row with the old value and flip
// is_active -- never mutate a row's value in place. A partial unique index
// (setting_key where is_active) means the current active row must be
// deactivated *before* the new one is inserted as active, not in parallel.

export function useAppSetting<T>(key: string, fallback: T) {
  return useQuery({
    queryKey: queryKeys.appSetting(key),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('id, value, description, updated_at')
        .eq('setting_key', key)
        .eq('is_active', true)
        .maybeSingle();
      if (error) throw error;
      return {
        id: data?.id ?? null,
        value: (data?.value as T | undefined) ?? fallback,
        description: data?.description ?? null,
        updatedAt: data?.updated_at ?? null,
      };
    },
  });
}

export function useAppSettingHistory(key: string) {
  return useQuery({
    queryKey: queryKeys.appSettingHistory(key),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_settings')
        .select('id, value, description, is_active, created_at')
        .eq('setting_key', key)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateAppSetting<T>(key: string) {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { value: T; description: string; currentRowId: string | null }) => {
      if (input.currentRowId) {
        const { error: deactivateError } = await supabase
          .from('app_settings')
          .update({ is_active: false })
          .eq('id', input.currentRowId);
        if (deactivateError) throw deactivateError;
      }

      const { data, error } = await supabase
        .from('app_settings')
        .insert({
          setting_key: key,
          value: input.value as never,
          description: input.description,
          is_active: true,
          created_by: userId ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appSetting(key) });
      queryClient.invalidateQueries({ queryKey: queryKeys.appSettingHistory(key) });
    },
  });
}

export function useRevertAppSetting(key: string) {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      historicalValue: unknown;
      historicalDescription: string | null;
      currentRowId: string | null;
    }) => {
      if (input.currentRowId) {
        const { error: deactivateError } = await supabase
          .from('app_settings')
          .update({ is_active: false })
          .eq('id', input.currentRowId);
        if (deactivateError) throw deactivateError;
      }

      const { data, error } = await supabase
        .from('app_settings')
        .insert({
          setting_key: key,
          value: input.historicalValue as never,
          description: input.historicalDescription,
          is_active: true,
          created_by: userId ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.appSetting(key) });
      queryClient.invalidateQueries({ queryKey: queryKeys.appSettingHistory(key) });
    },
  });
}
