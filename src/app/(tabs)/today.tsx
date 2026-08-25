import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useTodayMealPlan } from '@/hooks/use-today-meal-plan';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { useTodaysWorkoutSession } from '@/hooks/use-workout-session';
import { getISODayOfWeek } from '@/lib/date';

export default function Today() {
  const router = useRouter();
  const mealPlan = useTodayMealPlan();
  const activePlan = useActiveWorkoutPlan();
  const todaysSession = useTodaysWorkoutSession();

  const loading = mealPlan.isLoading || activePlan.isLoading || todaysSession.isLoading;
  const error = mealPlan.error ?? activePlan.error ?? todaysSession.error;

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const todayDow = getISODayOfWeek();
  const scheduledDay =
    activePlan.data?.workout_plan_days.find((day) => day.day_of_week === todayDow) ?? null;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <View className="gap-1">
          <Text className="text-3xl font-extrabold tracking-tight text-text dark:text-text-dark">
            Today
          </Text>
          <Text className="text-base text-text-muted dark:text-text-muted-dark">{todayLabel}</Text>
        </View>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load today's overview."
            onRetry={() => {
              mealPlan.refetch();
              activePlan.refetch();
              todaysSession.refetch();
            }}
          />
        ) : (
          <>
            <Card onPress={() => router.push('/(tabs)/meals')}>
              <View className="flex-row items-center justify-between">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">Meals</Text>
                <Text className="text-3xl font-extrabold text-primary dark:text-primary-dark">
                  {mealPlan.data?.entries?.length ?? 0}
                </Text>
              </View>
              {mealPlan.data?.entries && mealPlan.data.entries.length > 0 ? (
                <View className="mt-1 gap-1">
                  {mealPlan.data.entries.map((entry) => (
                    <Text
                      key={entry.id}
                      className="text-sm text-text-muted dark:text-text-muted-dark"
                    >
                      {entry.meal_slot.label} · {entry.recipe?.title ?? 'Recipe'}
                    </Text>
                  ))}
                </View>
              ) : (
                <Text className="mt-1 text-sm text-text-muted dark:text-text-muted-dark">
                  No meal plan for today yet -- tap to generate one.
                </Text>
              )}
            </Card>

            <Card onPress={() => router.push('/(tabs)/workouts')}>
              <View className="flex-row items-center justify-between">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">Workout</Text>
                {scheduledDay ? (
                  <Chip
                    label={todaysSession.data?.completed_at ? 'Done' : scheduledDay.label}
                    variant={todaysSession.data?.completed_at ? 'success' : 'info'}
                  />
                ) : (
                  <Chip label="Rest day" />
                )}
              </View>
              <Text className="mt-1 text-sm text-text-muted dark:text-text-muted-dark">
                {todaysSession.data?.completed_at
                  ? 'Workout logged for today.'
                  : todaysSession.data
                    ? 'In progress -- tap to continue.'
                    : scheduledDay
                      ? `${scheduledDay.label} is scheduled -- tap to start.`
                      : "No training scheduled today. Tap to log an ad-hoc workout if you'd like."}
              </Text>
            </Card>

            {!activePlan.data ? (
              <EmptyState
                title="No active workout plan"
                message="Set one up from the Workouts or Coach tab."
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
