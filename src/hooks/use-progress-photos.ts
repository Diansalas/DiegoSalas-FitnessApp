import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { uploadToBucket } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

export function useProgressPhotos() {
  const { session } = useSession();
  const userId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.progressPhotos(userId ?? ''),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('progress_photos')
        .select('*')
        .eq('user_id', userId!)
        .order('taken_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddProgressPhoto() {
  const { session } = useSession();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { localUri: string; mimeType: string; notes?: string }) => {
      const path = await uploadToBucket(
        'progress-photos',
        `${userId}/${Date.now()}.jpg`,
        input.localUri,
        input.mimeType,
      );
      const { data, error } = await supabase
        .from('progress_photos')
        .insert({ user_id: userId!, photo_path: path, notes: input.notes ?? null })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (userId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.progressPhotos(userId) });
      }
    },
  });
}
