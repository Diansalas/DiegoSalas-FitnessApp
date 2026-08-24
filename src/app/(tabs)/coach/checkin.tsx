import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import {
  useAICoachCheckins,
  useAICoachProfile,
  useCheckinContext,
  useCreateCheckin,
  useUpsertAICoachProfile,
} from '@/hooks/use-ai-coach';
import { useLatestMeasurement, useLogMeasurement } from '@/hooks/use-measurements';
import {
  useActiveWorkoutPlan,
  useCreatePlanExercises,
  useCreateWorkoutPlan,
  useDeactivateActivePlan,
} from '@/hooks/use-workout-plan';
import {
  buildPlanExerciseInserts,
  FATIGUE_LEVELS,
  PRIMARY_GOALS,
  TRAINING_DAYS_OPTIONS,
  type FatigueLevel,
  type GeneratedDay,
  type PrimaryGoal,
} from '@/lib/ai-coach';
import { getTodayISO } from '@/lib/date';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { generateDefaultPlanDays, suggestSplitType, type SplitType } from '@/lib/workout-plan';

type CheckinResponse = {
  ok: true;
  split_type: SplitType;
  adjustment_type: 'progress' | 'hold' | 'deload' | 'reduce' | 'initial';
  reasoning: string;
  days: GeneratedDay[];
};

const ADJUSTMENT_LABEL: Record<CheckinResponse['adjustment_type'], string> = {
  initial: 'Initial',
  progress: 'Progress',
  hold: 'Hold',
  deload: 'Deload',
  reduce: 'Reduce',
};

export default function CoachCheckin() {
  const router = useRouter();
  const profile = useAICoachProfile();
  const checkins = useAICoachCheckins();
  const activePlan = useActiveWorkoutPlan();
  const latestMeasurement = useLatestMeasurement();
  const logMeasurement = useLogMeasurement();
  const upsertProfile = useUpsertAICoachProfile();
  const createCheckin = useCreateCheckin();
  const deactivatePlan = useDeactivateActivePlan();
  const createPlan = useCreateWorkoutPlan();
  const createPlanExercises = useCreatePlanExercises();

  const [fatigueLevel, setFatigueLevel] = useState<FatigueLevel | null>(null);
  const [updatedGoal, setUpdatedGoal] = useState<PrimaryGoal | null>(null);
  const [updatedDays, setUpdatedDays] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState('');

  const [result, setResult] = useState<CheckinResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planExercises = (activePlan.data?.workout_plan_days ?? []).flatMap((day) =>
    day.workout_plan_exercises.map((planExercise) => ({
      id: planExercise.id,
      target_sets: planExercise.target_sets,
      target_reps_min: planExercise.target_reps_min,
      target_reps_max: planExercise.target_reps_max,
      exercise: planExercise.exercise,
    })),
  );
  const referenceDateISO = checkins.data?.[0]?.checkin_date ?? activePlan.data?.created_at;

  const context = useCheckinContext({
    planId: activePlan.data?.id,
    planDayIds: activePlan.data?.workout_plan_days.map((day) => day.id),
    daysPerWeek: profile.data?.training_days_per_week,
    planExercises,
    referenceDateISO,
  });

  const effectiveGoal = updatedGoal ?? (profile.data?.primary_goal as PrimaryGoal | undefined);
  const effectiveDays = updatedDays ?? profile.data?.training_days_per_week;

  async function handleGenerate() {
    if (!profile.data || !context.data || !fatigueLevel || !effectiveGoal || !effectiveDays) return;
    setLoading(true);
    setError(null);
    try {
      const previousWeightKg = latestMeasurement.data?.weight_kg ?? null;
      const currentWeightKg = Number(weightKg) > 0 ? Number(weightKg) : null;

      const data = await invokeEdgeFunction<CheckinResponse>('generate-workout-routine', {
        training_days_per_week: effectiveDays,
        session_length_minutes: profile.data.session_length_minutes,
        experience_level: profile.data.experience_level,
        primary_goal: effectiveGoal,
        injuries_limitations: profile.data.injuries_limitations,
        equipment_available: profile.data.equipment_available,
        suggested_split_type: suggestSplitType(effectiveDays),
        checkin_context: {
          current_plan: planExercises.map((pe) => ({
            exercise_name: pe.exercise?.name ?? 'Unknown exercise',
            target_sets: pe.target_sets,
            target_reps_min: pe.target_reps_min,
            target_reps_max: pe.target_reps_max,
          })),
          performance_summary: context.data.performanceSummary,
          sessions_expected: context.data.sessionsExpected,
          sessions_logged: context.data.sessionsLogged,
          reported_fatigue_level: fatigueLevel,
          weight_trend:
            previousWeightKg != null && currentWeightKg != null
              ? { previous_kg: previousWeightKg, current_kg: currentWeightKg }
              : null,
        },
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't run your check-in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept() {
    if (!result || !profile.data || !context.data) return;
    setSaving(true);
    setError(null);
    try {
      if (Number(weightKg) > 0) {
        await logMeasurement.mutateAsync({ weightKg: Number(weightKg) });
      }

      const goalChanged = updatedGoal != null && updatedGoal !== profile.data.primary_goal;
      const daysChanged =
        updatedDays != null && updatedDays !== profile.data.training_days_per_week;
      if (goalChanged || daysChanged) {
        await upsertProfile.mutateAsync({
          training_days_per_week: updatedDays ?? profile.data.training_days_per_week,
          session_length_minutes: profile.data.session_length_minutes,
          experience_level: profile.data.experience_level,
          primary_goal: updatedGoal ?? profile.data.primary_goal,
          injuries_limitations: profile.data.injuries_limitations,
          equipment_available: profile.data.equipment_available,
        });
      }

      let resultingPlanId: string | null = null;
      if (result.adjustment_type !== 'hold') {
        if (activePlan.data) {
          await deactivatePlan.mutateAsync(activePlan.data.id);
        }
        const { plan, days: planDays } = await createPlan.mutateAsync({
          name: `AI Coach — ${result.split_type.replace('_', ' ')}`,
          splitType: result.split_type,
          daysPerWeek: effectiveDays!,
          source: 'ai_coach',
        });
        await createPlanExercises.mutateAsync(buildPlanExerciseInserts(result.days, planDays));
        resultingPlanId = plan.id;
      }

      await createCheckin.mutateAsync({
        checkin_date: getTodayISO(),
        reported_missed_sessions: context.data.missedSessions,
        reported_fatigue_level: fatigueLevel,
        updated_goal: goalChanged ? updatedGoal : null,
        updated_training_days_per_week: daysChanged ? updatedDays : null,
        adjustment_type: result.adjustment_type,
        adjustment_reasoning: result.reasoning,
        resulting_workout_plan_id: resultingPlanId,
      });

      router.replace('/(tabs)/coach');
    } catch {
      setError("Couldn't save your check-in. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (profile.isLoading || activePlan.isLoading || context.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (!activePlan.data) {
    return (
      <Screen>
        <ErrorState message="You don't have an active plan to check in on yet." />
      </Screen>
    );
  }

  if (result) {
    const dayLabels =
      result.adjustment_type === 'hold'
        ? []
        : generateDefaultPlanDays(result.split_type, effectiveDays!).map((day) => day.label);

    return (
      <Screen>
        <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
          <View className="flex-row items-center gap-2">
            <Text className="text-2xl font-bold text-text dark:text-text-dark">
              Check-in result
            </Text>
            <Chip label={ADJUSTMENT_LABEL[result.adjustment_type]} variant="info" />
          </View>
          <Card>
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {result.reasoning}
            </Text>
          </Card>

          {error ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text>
          ) : null}

          {result.adjustment_type === 'hold' ? (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              Your plan stays exactly as-is.
            </Text>
          ) : (
            result.days.map((day, index) => (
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
                      </Text>
                    </View>
                  ))}
                </View>
              </Card>
            ))
          )}

          <Button label="Accept" onPress={handleAccept} loading={saving} />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Check in</Text>

        {context.data ? (
          <Card>
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {context.data.sessionsLogged} of {context.data.sessionsExpected} expected sessions
              logged
              {context.data.missedSessions > 0 ? ` (${context.data.missedSessions} missed)` : ''}.
            </Text>
          </Card>
        ) : null}

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            How has your fatigue been?
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {FATIGUE_LEVELS.map((level) => (
              <Chip
                key={level.value}
                label={level.label}
                variant={fatigueLevel === level.value ? 'selected' : 'default'}
                onPress={() => setFatigueLevel(level.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Update your goal (optional)
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {PRIMARY_GOALS.map((goal) => (
              <Chip
                key={goal.value}
                label={goal.label}
                variant={effectiveGoal === goal.value ? 'selected' : 'default'}
                onPress={() => setUpdatedGoal(goal.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Update training days per week (optional)
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {TRAINING_DAYS_OPTIONS.map((days) => (
              <Chip
                key={days}
                label={String(days)}
                variant={effectiveDays === days ? 'selected' : 'default'}
                onPress={() => setUpdatedDays(days)}
              />
            ))}
          </View>
        </View>

        <TextField
          label="Current weight (kg, optional)"
          value={weightKg}
          onChangeText={setWeightKg}
          keyboardType="decimal-pad"
        />

        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        <Button
          label="Get my adjustment"
          onPress={handleGenerate}
          loading={loading}
          disabled={!fatigueLevel}
        />
      </ScrollView>
    </Screen>
  );
}
