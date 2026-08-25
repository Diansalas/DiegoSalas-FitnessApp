import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { Widget } from '@/components/ui/widget';
import { MealRow } from '@/components/meal-row';
import { useImageSource } from '@/hooks/use-app-images';
import { useTodayMealPlan } from '@/hooks/use-today-meal-plan';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { useTodaysWorkoutSession } from '@/hooks/use-workout-session';
import { getISODayOfWeek } from '@/lib/date';
import { widgetAccents } from '@/lib/theme-colors';

export default function Today() {
  const router = useRouter();
  const heroSource = useImageSource('today');
  const mealsWidgetImage = useImageSource('todayMeals');
  const workoutWidgetImage = useImageSource('todayWorkout');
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

  const workoutStatus = todaysSession.data?.completed_at
    ? 'Done'
    : todaysSession.data
      ? 'In progress'
      : scheduledDay
        ? scheduledDay.label
        : 'Rest day';
  const workoutAccent = todaysSession.data?.completed_at
    ? widgetAccents.green
    : scheduledDay
      ? widgetAccents.orange
      : widgetAccents.blue;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <HeroBanner source={heroSource} title="Today" subtitle={todayLabel} />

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
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Widget
                  icon="restaurant"
                  accentColor={widgetAccents.blue}
                  label="Meals planned"
                  value={String(mealPlan.data?.entries?.length ?? 0)}
                  backgroundImage={mealsWidgetImage}
                  onPress={() => router.push('/(tabs)/meals')}
                />
              </View>
              <View className="flex-1">
                <Widget
                  icon="barbell"
                  accentColor={workoutAccent}
                  label="Workout"
                  value={workoutStatus}
                  backgroundImage={workoutWidgetImage}
                  onPress={() => router.push('/(tabs)/workouts')}
                />
              </View>
            </View>

            {mealPlan.data?.entries && mealPlan.data.entries.length > 0 ? (
              <View className="gap-2">
                {mealPlan.data.entries.map((entry) => (
                  <MealRow key={entry.id} entry={entry} />
                ))}
              </View>
            ) : null}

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
