import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// targetUserId is only present when a coach reaches this screen from a
// client's detail page -- absent for the normal self-use path.
export default function PlanOverview() {
  const router = useRouter();
  const { targetUserId } = useLocalSearchParams<{ targetUserId?: string }>();
  const activePlan = useActiveWorkoutPlan(targetUserId);
  const extraParams = targetUserId ? { targetUserId } : {};

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        {activePlan.isLoading ? (
          <ActivityIndicator />
        ) : activePlan.error ? (
          <ErrorState message="Couldn't load your plan." onRetry={() => activePlan.refetch()} />
        ) : !activePlan.data ? (
          <EmptyState
            title="No active plan yet"
            message="Build a weekly plan to get started."
            actionLabel="Build a plan"
            onAction={() =>
              router.push({ pathname: '/(tabs)/workouts/plan/new', params: extraParams })
            }
          />
        ) : (
          <>
            <View className="gap-1">
              <Text className="text-2xl font-bold text-text dark:text-text-dark">
                {activePlan.data.name}
              </Text>
              <Text className="text-base text-text-muted dark:text-text-muted-dark">
                {activePlan.data.split_type.replace('_', ' ')} · {activePlan.data.days_per_week}{' '}
                days/week
              </Text>
            </View>

            <View className="gap-3">
              {activePlan.data.workout_plan_days.map((day) => (
                <Card
                  key={day.id}
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/workouts/plan/day/[dayId]',
                      params: { dayId: day.id, ...extraParams },
                    })
                  }
                >
                  <Text className="text-base font-semibold text-text dark:text-text-dark">
                    {day.label}
                  </Text>
                  <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                    {DAY_NAMES[day.day_of_week - 1]} · {day.workout_plan_exercises.length} exercise
                    {day.workout_plan_exercises.length === 1 ? '' : 's'}
                  </Text>
                </Card>
              ))}
            </View>

            <Button
              label="Start a new plan"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/(tabs)/workouts/plan/new', params: extraParams })
              }
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
