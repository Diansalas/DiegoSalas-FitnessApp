import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/session-context';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';

export function useMyClients() {
  const { session } = useSession();
  const coachId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.myClients(coachId ?? ''),
    enabled: !!coachId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coach_client_links')
        .select('*')
        .eq('coach_id', coachId!)
        .eq('status', 'accepted')
        .order('client_email', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function usePendingInvitesSent() {
  const { session } = useSession();
  const coachId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.invitesSent(coachId ?? ''),
    enabled: !!coachId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coach_client_links')
        .select('*')
        .eq('coach_id', coachId!)
        .eq('status', 'pending')
        .order('invited_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function usePendingInvitesReceived() {
  const { session } = useSession();
  const clientId = session?.user.id;

  return useQuery({
    queryKey: queryKeys.invitesReceived(clientId ?? ''),
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('coach_client_links')
        .select('*')
        .eq('client_id', clientId!)
        .eq('status', 'pending')
        .order('invited_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useInviteClient() {
  const { session } = useSession();
  const coachId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clientEmail: string) => {
      const data = await invokeEdgeFunction<{ ok: true; link: Tables<'coach_client_links'> }>(
        'invite-client',
        { client_email: clientEmail },
      );
      return data.link;
    },
    onSuccess: () => {
      if (coachId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.invitesSent(coachId) });
      }
    },
  });
}

export function useRespondToInvite() {
  const { session } = useSession();
  const clientId = session?.user.id;
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { linkId: string; accept: boolean }) => {
      const { error } = await supabase
        .from('coach_client_links')
        .update({
          status: input.accept ? 'accepted' : 'declined',
          responded_at: new Date().toISOString(),
        })
        .eq('id', input.linkId);
      if (error) throw error;
    },
    onSuccess: () => {
      if (clientId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.invitesReceived(clientId) });
      }
    },
  });
}
