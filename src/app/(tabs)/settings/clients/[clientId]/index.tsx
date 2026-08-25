import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { getNWeeksAgoISO } from '@/lib/date';
import { supabase } from '@/lib/supabase';

// Completion-status visibility only, per the coach/client scope boundary --
// counts completed sessions, doesn't read individual exercise_logs.
function useClientRecentSessions(clientId: string) {
  return useQuery({
    queryKey: ['coach-clients', 'recent-sessions', clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('workout_sessions')
        .select('id, started_at, completed_at')
        .eq('user_id', clientId)
        .gte('started_at', `${getNWeeksAgoISO(1)}T00:00:00`)
        .order('started_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export default function ClientDetail() {
  const router = useRouter();
  const { clientId, clientEmail } = useLocalSearchParams<{
    clientId: string;
    clientEmail?: string;
  }>();
  const activePlan = useActiveWorkoutPlan(clientId);
  const recentSessions = useClientRecentSessions(clientId!);

  const loading = activePlan.isLoading || recentSessions.isLoading;
  const error = activePlan.error ?? recentSessions.error;
  const completedThisWeek = recentSessions.data?.filter((s) => s.completed_at).length ?? 0;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">
          {clientEmail ?? 'Client'}
        </Text>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load this client."
            onRetry={() => {
              activePlan.refetch();
              recentSessions.refetch();
            }}
          />
        ) : (
          <>
            <Card>
              <Text className="text-base font-semibold text-text dark:text-text-dark">
                This week
              </Text>
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                {completedThisWeek} workout{completedThisWeek === 1 ? '' : 's'} completed since{' '}
                {getNWeeksAgoISO(1)}.
              </Text>
            </Card>

            {activePlan.data ? (
              <Card>
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  Active plan: {activePlan.data.name}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  {activePlan.data.split_type.replace('_', ' ')} · {activePlan.data.days_per_week}{' '}
                  days/week
                </Text>
              </Card>
            ) : (
              <EmptyState
                title="No active workout plan"
                message="Build one for this client below."
              />
            )}

            <Button
              label={activePlan.data ? 'Edit workout plan' : 'Build a workout plan'}
              onPress={() =>
                router.push({
                  pathname: activePlan.data ? '/(tabs)/workouts/plan' : '/(tabs)/workouts/plan/new',
                  params: { targetUserId: clientId },
                })
              }
            />
            <Button
              label="Generate a meal plan"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/meals/generate',
                  params: { targetUserId: clientId },
                })
              }
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
