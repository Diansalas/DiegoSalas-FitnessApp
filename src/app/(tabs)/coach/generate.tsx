import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useAICoachProfile } from '@/hooks/use-ai-coach';
import {
  useActiveWorkoutPlan,
  useCreatePlanExercises,
  useCreateWorkoutPlan,
  useDeactivateActivePlan,
} from '@/hooks/use-workout-plan';
import { buildPlanExerciseInserts, type GeneratedDay } from '@/lib/ai-coach';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { generateDefaultPlanDays, suggestSplitType, type SplitType } from '@/lib/workout-plan';

type GenerateResponse = {
  ok: true;
  split_type: SplitType;
  adjustment_type: string;
  reasoning: string;
  days: GeneratedDay[];
};

export default function CoachGenerate() {
  const router = useRouter();
  const profile = useAICoachProfile();
  const activePlan = useActiveWorkoutPlan();
  const deactivatePlan = useDeactivateActivePlan();
  const createPlan = useCreateWorkoutPlan();
  const createPlanExercises = useCreatePlanExercises();

  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function generate() {
    if (!profile.data) return;
    setLoading(true);
    setError(null);
    try {
      const data = await invokeEdgeFunction<GenerateResponse>('generate-workout-routine', {
        training_days_per_week: profile.data.training_days_per_week,
        session_length_minutes: profile.data.session_length_minutes,
        experience_level: profile.data.experience_level,
        primary_goal: profile.data.primary_goal,
        injuries_limitations: profile.data.injuries_limitations,
        equipment_available: profile.data.equipment_available,
        suggested_split_type: suggestSplitType(profile.data.training_days_per_week),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't generate a routine.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (profile.data) generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.data]);

  async function handleAccept() {
    if (!result || !profile.data) return;
    setSaving(true);
    setError(null);
    try {
      if (activePlan.data) {
        await deactivatePlan.mutateAsync(activePlan.data.id);
      }
      const { days: planDays } = await createPlan.mutateAsync({
        name: `AI Coach — ${result.split_type.replace('_', ' ')}`,
        splitType: result.split_type,
        daysPerWeek: profile.data.training_days_per_week,
        source: 'ai_coach',
      });
      await createPlanExercises.mutateAsync(buildPlanExerciseInserts(result.days, planDays));
      router.replace('/(tabs)/workouts');
    } catch {
      setError("Couldn't save your routine. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (profile.isLoading || (loading && !result)) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator />
          <Text className="text-base text-text-muted dark:text-text-muted-dark">
            Building your routine...
          </Text>
        </View>
      </Screen>
    );
  }

  if (error && !result) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={generate} />
      </Screen>
    );
  }

  if (!result) return null;

  const dayLabels = generateDefaultPlanDays(
    result.split_type,
    profile.data!.training_days_per_week,
  ).map((day) => day.label);

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Your routine</Text>
        <Card>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            {result.reasoning}
          </Text>
        </Card>

        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        {result.days.map((day, index) => (
          <Card key={index}>
            <View className="gap-2">
              <Text className="text-lg font-semibold text-text dark:text-text-dark">
                {dayLabels[index]}
              </Text>
              {day.exercises.map((exercise, exerciseIndex) => (
                <View key={exerciseIndex} className="gap-0.5">
                  <Text className="text-base text-text dark:text-text-dark">
                    {exercise.exercise_name}
                  </Text>
                  <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                    {exercise.target_sets ?? '?'} sets x {exercise.target_reps_min ?? '?'}-
                    {exercise.target_reps_max ?? '?'} reps
                    {exercise.target_rest_seconds ? ` · ${exercise.target_rest_seconds}s rest` : ''}
                  </Text>
                  {exercise.substitution_note ? (
                    <Text className="text-sm text-warning dark:text-warning-dark">
                      {exercise.substitution_note}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          </Card>
        ))}

        <Button label="Regenerate" variant="secondary" onPress={generate} loading={loading} />
        <Button label="Accept & start this plan" onPress={handleAccept} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
