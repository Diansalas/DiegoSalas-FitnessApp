import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { BarChart } from '@/components/ui/bar-chart';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LineChart } from '@/components/ui/line-chart';
import { Screen } from '@/components/ui/screen';
import { useMeasurements } from '@/hooks/use-measurements';
import { usePersonalRecords, useWorkoutLogsInRange } from '@/hooks/use-workout-history';
import { formatShortDate, getDateRangeForPreset, type DateRangePreset } from '@/lib/date';

const PRESET_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

type MeasurementMetric = {
  key:
    | 'weight_kg'
    | 'waist_cm'
    | 'chest_cm'
    | 'hips_cm'
    | 'right_bicep_cm'
    | 'right_thigh_cm'
    | 'back_cm';
  label: string;
  chartTitle: string;
};

const MEASUREMENT_METRICS: MeasurementMetric[] = [
  { key: 'weight_kg', label: 'Weight', chartTitle: 'Weight (kg)' },
  { key: 'waist_cm', label: 'Waist', chartTitle: 'Waist (cm)' },
  { key: 'chest_cm', label: 'Chest', chartTitle: 'Chest (cm)' },
  { key: 'hips_cm', label: 'Hips', chartTitle: 'Hips (cm)' },
  { key: 'right_bicep_cm', label: 'Right bicep', chartTitle: 'Right bicep (cm)' },
  { key: 'right_thigh_cm', label: 'Right thigh', chartTitle: 'Right thigh (cm)' },
  { key: 'back_cm', label: 'Back', chartTitle: 'Back (cm)' },
];

function readMetricValue(
  measurement: { weight_kg: number | null; body_measurements: unknown },
  metricKey: MeasurementMetric['key'],
): number | null {
  if (metricKey === 'weight_kg') return measurement.weight_kg;
  const bodyMeasurements = measurement.body_measurements as Record<string, number> | null;
  const value = bodyMeasurements?.[metricKey];
  return typeof value === 'number' ? value : null;
}

export default function WorkoutHistory() {
  const router = useRouter();
  const params = useLocalSearchParams<{ rangeStart?: string; rangeEnd?: string }>();

  const [preset, setPreset] = useState<DateRangePreset | 'custom'>('week');
  const [customRange, setCustomRange] = useState<{ startISO: string; endISO: string } | null>(null);
  const [metricKey, setMetricKey] = useState<MeasurementMetric['key']>('weight_kg');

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

  const selectedMetric = MEASUREMENT_METRICS.find((m) => m.key === metricKey)!;

  const metricPoints = (measurements.data ?? [])
    .filter((m) => m.measured_at.slice(0, 10) >= startISO && m.measured_at.slice(0, 10) <= endISO)
    .map((m) => ({ measuredAt: m.measured_at, value: readMetricValue(m, metricKey) }))
    .filter((p): p is { measuredAt: string; value: number } => p.value != null);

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
                    <Card key={pr.exerciseId} variant="solid">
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
                {selectedMetric.chartTitle}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {MEASUREMENT_METRICS.map((metric) => (
                  <Chip
                    key={metric.key}
                    label={metric.label}
                    variant={metricKey === metric.key ? 'selected' : 'default'}
                    onPress={() => setMetricKey(metric.key)}
                  />
                ))}
              </View>
              {metricPoints.length > 0 ? (
                <LineChart
                  data={metricPoints.map((p) => ({
                    label: formatShortDate(p.measuredAt.slice(0, 10)),
                    value: p.value,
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
