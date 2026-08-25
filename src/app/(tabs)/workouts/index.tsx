import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { getISODayOfWeek } from '@/lib/date';
import { useActiveWorkoutPlan } from '@/hooks/use-workout-plan';
import { useStartWorkoutSession, useTodaysWorkoutSession } from '@/hooks/use-workout-session';
import { heroImages } from '@/lib/images';

export default function WorkoutsHub() {
  const router = useRouter();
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
        <HeroBanner source={heroImages.workouts} title="Workouts" subtitle="Train with intent" />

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

            <Card onPress={() => router.push('/(tabs)/workouts/plan')}>
              <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
                My Plan
              </Text>
              <Text className="mt-1 text-base text-text dark:text-text-dark">
                {activePlan.data.name} · {activePlan.data.days_per_week} days/week
              </Text>
            </Card>
          </>
        )}

        <Card onPress={() => router.push('/(tabs)/workouts/library')}>
          <Text className="text-base font-semibold text-text dark:text-text-dark">
            Exercise Library
          </Text>
        </Card>
        <Card onPress={() => router.push('/(tabs)/workouts/history')}>
          <Text className="text-base font-semibold text-text dark:text-text-dark">Progress</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}
