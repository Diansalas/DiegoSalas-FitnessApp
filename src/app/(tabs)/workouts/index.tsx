import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { Widget } from '@/components/ui/widget';
import { useImageSource } from '@/hooks/use-app-images';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { useStartWorkoutSession, useTodaysWorkoutSession } from '@/hooks/use-workout-session';
import { getISODayOfWeek } from '@/lib/date';
import { widgetAccents } from '@/lib/theme-colors';

export default function WorkoutsHub() {
  const router = useRouter();
  const heroSource = useImageSource('workouts');
  const myPlanImage = useImageSource('workoutsMyPlan');
  const libraryImage = useImageSource('workoutsLibrary');
  const progressImage = useImageSource('workoutsProgress');
  const activePlan = useActiveWorkoutPlan();
  const todaysSession = useTodaysWorkoutSession();
  const startSession = useStartWorkoutSession();

  const loading = activePlan.isLoading || todaysSession.isLoading;
  const error = activePlan.error ?? todaysSession.error;

  function handleStartSession(workoutPlanDayId: string | null) {
    const sessionId = startSession.start(workoutPlanDayId);
    router.push(`/(tabs)/workouts/session/${sessionId}`);
  }

  const todayDow = getISODayOfWeek();
  const scheduledDay =
    activePlan.data?.workout_plan_days.find((d) => d.day_of_week === todayDow) ?? null;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4" showsVerticalScrollIndicator={false}>
        <HeroBanner source={heroSource} title="Workouts" subtitle="Train with intent" />

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load your workout setup."
            onRetry={() => {
              activePlan.refetch();
              todaysSession.refetch();
            }}
          />
        ) : !activePlan.data ? (
          <>
            <EmptyState
              title="No active plan yet"
              message="Build a weekly plan to get scheduled workouts, or log one ad hoc anytime."
              actionLabel="Build a plan"
              onAction={() => router.push('/(tabs)/workouts/plan/new')}
            />
            <Button
              label="Start an ad-hoc workout"
              variant="secondary"
              onPress={() => handleStartSession(null)}
              loading={startSession.isPending}
            />
          </>
        ) : (
          <>
            {todaysSession.data?.completed_at ? (
              <Card>
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  Workout complete for today
                </Text>
                <View className="mt-3">
                  <Button
                    label="Log another workout"
                    variant="secondary"
                    onPress={() => handleStartSession(null)}
                    loading={startSession.isPending}
                  />
                </View>
              </Card>
            ) : todaysSession.data ? (
              <Button
                label="Continue today's workout"
                onPress={() => router.push(`/(tabs)/workouts/session/${todaysSession.data!.id}`)}
              />
            ) : scheduledDay ? (
              <Button
                label={`Start today's workout: ${scheduledDay.label}`}
                onPress={() => handleStartSession(scheduledDay.id)}
                loading={startSession.isPending}
              />
            ) : (
              <Card>
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  Rest day
                </Text>
                <View className="mt-3">
                  <Button
                    label="Start an ad-hoc workout anyway"
                    variant="secondary"
                    onPress={() => handleStartSession(null)}
                    loading={startSession.isPending}
                  />
                </View>
              </Card>
            )}

            <Widget
              icon="calendar"
              accentColor={widgetAccents.orange}
              label={activePlan.data.name}
              value={String(activePlan.data.days_per_week)}
              unit="days/week"
              backgroundImage={myPlanImage}
              onPress={() => router.push('/(tabs)/workouts/plan')}
            />
          </>
        )}

        <View className="flex-row gap-3">
          <View className="flex-1">
            <Widget
              icon="barbell"
              accentColor={widgetAccents.purple}
              label="Exercise Library"
              value=""
              backgroundImage={libraryImage}
              onPress={() => router.push('/(tabs)/workouts/library')}
            />
          </View>
          <View className="flex-1">
            <Widget
              icon="trending-up"
              accentColor={widgetAccents.cyan}
              label="Progress"
              value=""
              backgroundImage={progressImage}
              onPress={() => router.push('/(tabs)/workouts/history')}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
