import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { BarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useMeasurements } from '@/hooks/use-measurements';
import { usePersonalRecords, useWorkoutLogsInRange } from '@/hooks/use-workout-history';
import { formatShortDate, getDateRangeForPreset, type DateRangePreset } from '@/lib/date';

const PRESET_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export default function WorkoutHistory() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rangeStart?: string; rangeEnd?: string }>();

  const [preset, setPreset] = useState<DateRangePreset | 'custom'>('week');
  const [customRange, setCustomRange] = useState<{ startISO: string; endISO: string } | null>(null);

  useEffect(() => {
    if (params.rangeStart && params.rangeEnd) {
      setCustomRange({ startISO: params.rangeStart, endISO: params.rangeEnd });
      setPreset('custom');
    }
  }, [params.rangeStart, params.rangeEnd]);

  const { startISO, endISO } =
    preset === 'custom' && customRange
      ? customRange
      : getDateRangeForPreset(preset === 'custom' ? 'week' : preset);

  const rangeSummary = useWorkoutLogsInRange(startISO, endISO);
  const personalRecords = usePersonalRecords();
  const measurements = useMeasurements();

  const loading = rangeSummary.isLoading || personalRecords.isLoading || measurements.isLoading;
  const error = rangeSummary.error ?? personalRecords.error ?? measurements.error;

  const weightPoints =
    measurements.data?.filter(
      (m) =>
        m.weight_kg != null &&
        m.measured_at.slice(0, 10) >= startISO &&
        m.measured_at.slice(0, 10) <= endISO,
    ) ?? [];

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Progress</Text>

        <View className="flex-row flex-wrap gap-2">
          {PRESET_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              variant={preset === option.value ? 'selected' : 'default'}
              onPress={() => setPreset(option.value)}
            />
          ))}
          <Chip
            label={preset === 'custom' ? `${startISO} → ${endISO}` : 'Custom'}
            variant={preset === 'custom' ? 'selected' : 'default'}
            onPress={() => router.push('/(tabs)/workouts/history/date-range')}
          />
        </View>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load your progress."
            onRetry={() => {
              rangeSummary.refetch();
              personalRecords.refetch();
              measurements.refetch();
            }}
          />
        ) : (
          <>
            <View className="flex-row flex-wrap gap-4">
              <View>
                <Text className="text-2xl font-bold text-text dark:text-text-dark">
                  {rangeSummary.data?.daysTrained ?? 0}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  Days trained
                </Text>
              </View>
              <View>
                <Text className="text-2xl font-bold text-text dark:text-text-dark">
                  {rangeSummary.data?.totalSets ?? 0}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  Sets logged
                </Text>
              </View>
              <View>
                <Text className="text-2xl font-bold text-text dark:text-text-dark">
                  {rangeSummary.data?.totalReps ?? 0}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  Reps logged
                </Text>
              </View>
              {rangeSummary.data && rangeSummary.data.totalCardioMinutes > 0 ? (
                <View>
                  <Text className="text-2xl font-bold text-text dark:text-text-dark">
                    {rangeSummary.data.totalCardioMinutes}
                  </Text>
                  <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                    Cardio minutes
                  </Text>
                </View>
              ) : null}
            </View>

            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">
                Sets logged
              </Text>
              {rangeSummary.data && rangeSummary.data.totalSets > 0 ? (
                <BarChart
                  data={rangeSummary.data.series.map((b) => ({
                    label: formatShortDate(b.bucketStartISO),
                    value: b.totalSets,
                  }))}
                />
              ) : (
                <EmptyState title="No sets logged in this range" />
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
                <EmptyState title="No measurements logged in this range" />
              )}
              <Button
                label="Log a measurement"
                variant="secondary"
                onPress={() => router.push('/(tabs)/workouts/history/log-measurement')}
              />
            </View>

            <Card onPress={() => router.push('/(tabs)/workouts/history/photos')}>
              <Text className="text-base font-semibold text-text dark:text-text-dark">
                Progress Photos
              </Text>
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
