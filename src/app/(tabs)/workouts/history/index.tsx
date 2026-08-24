import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { BarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useMeasurements } from '@/hooks/use-measurements';
import { usePersonalRecords, useWeeklyVolume } from '@/hooks/use-workout-history';
import { formatShortDate } from '@/lib/date';

export default function WorkoutHistory() {
  const router = useRouter();
  const weeklyVolume = useWeeklyVolume(8);
  const personalRecords = usePersonalRecords();
  const measurements = useMeasurements();

  const loading = weeklyVolume.isLoading || personalRecords.isLoading || measurements.isLoading;
  const error = weeklyVolume.error ?? personalRecords.error ?? measurements.error;

  const hasAnyVolume = weeklyVolume.data?.some((b) => b.totalSets > 0) ?? false;
  const weightPoints = measurements.data?.filter((m) => m.weight_kg != null) ?? [];

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Progress</Text>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load your progress."
            onRetry={() => {
              weeklyVolume.refetch();
              personalRecords.refetch();
              measurements.refetch();
            }}
          />
        ) : (
          <>
            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">
                Sets logged per week
              </Text>
              {hasAnyVolume ? (
                <BarChart
                  data={
                    weeklyVolume.data?.map((b) => ({
                      label: formatShortDate(b.weekStartISO),
                      value: b.totalSets,
                    })) ?? []
                  }
                />
              ) : (
                <EmptyState title="No sets logged yet" />
              )}
            </View>

            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">
                Personal records
              </Text>
              {personalRecords.data && personalRecords.data.length > 0 ? (
                <View className="gap-3">
                  {personalRecords.data.map((pr) => (
                    <Card key={pr.exerciseId}>
                      <Text className="text-base font-semibold text-text dark:text-text-dark">
                        {pr.exerciseName}
                      </Text>
                      <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                        {pr.weightKg} kg × {pr.reps} reps
                      </Text>
                    </Card>
                  ))}
                </View>
              ) : (
                <EmptyState
                  title="No sets logged yet"
                  message="Your PRs will show up here once you log some sets."
                />
              )}
            </View>

            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">
                Weight (kg)
              </Text>
              {weightPoints.length > 0 ? (
                <BarChart
                  data={weightPoints.map((m) => ({
                    label: formatShortDate(m.measured_at.slice(0, 10)),
                    value: m.weight_kg!,
                  }))}
                />
              ) : (
                <EmptyState title="No measurements logged yet" />
              )}
              <Button
                label="Log a measurement"
                variant="secondary"
                onPress={() => router.push('/(tabs)/workouts/history/log-measurement')}
              />
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
