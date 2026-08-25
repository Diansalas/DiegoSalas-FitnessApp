import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useSession } from '@/context/session-context';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';

const ROLES: Tables<'profiles'>['role'][] = ['user', 'coach', 'admin'];

function useAllProfiles() {
  return useQuery({
    queryKey: queryKeys.allProfiles(),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('email', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

function useSetUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; role: Tables<'profiles'>['role'] }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ role: input.role })
        .eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.allProfiles() });
    },
  });
}

export default function UserManagement() {
  const { session } = useSession();
  const profiles = useAllProfiles();
  const setRole = useSetUserRole();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSetRole(id: string, role: Tables<'profiles'>['role']) {
    setPendingId(id);
    setError(null);
    try {
      await setRole.mutateAsync({ id, role });
    } catch {
      setError("Couldn't update that user's role. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  if (profiles.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (profiles.error) {
    return (
      <Screen>
        <ErrorState message="Couldn't load users." onRetry={() => profiles.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">User Management</Text>
        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        {profiles.data?.map((profile) => (
          <Card key={profile.id} variant="solid">
            <Text className="text-base font-semibold text-text dark:text-text-dark">
              {profile.email}
              {profile.id === session?.user.id ? ' (you)' : ''}
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {ROLES.map((role) => (
                <Chip
                  key={role}
                  label={role}
                  variant={profile.role === role ? 'selected' : 'default'}
                  disabled={pendingId === profile.id}
                  onPress={() => handleSetRole(profile.id, role)}
                />
              ))}
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
