import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ElapsedTimer } from '@/components/ui/elapsed-timer';
import { ErrorState } from '@/components/ui/error-state';
import { NumberStepper } from '@/components/ui/number-stepper';
import { RestTimer } from '@/components/ui/rest-timer';
import { TextField } from '@/components/ui/text-field';
import { useReadyToProgress } from '@/hooks/use-workout-history';
import { useFinishWorkoutSession, useLogSet, useWorkoutSession } from '@/hooks/use-workout-session';
import { MAX_CONTENT_WIDTH } from '@/lib/layout';
import { themeColors } from '@/lib/theme-colors';
import { DEFAULT_AD_HOC_REST_SECONDS } from '@/lib/workout-plan';
import type { Tables } from '@/types/database.types';

type ExerciseLog = Tables<'exercise_logs'> & { exercise: Tables<'exercises'> };
type PlanExercise = Tables<'workout_plan_exercises'> & { exercise: Tables<'exercises'> };

function StrengthLogFields({
  reps,
  setReps,
  weightKgText,
  setWeightKgText,
  rpe,
  setRpe,
}: {
  reps: number;
  setReps: (v: number) => void;
  weightKgText: string;
  setWeightKgText: (v: string) => void;
  rpe: number;
  setRpe: (v: number) => void;
}) {
  return (
    <View className="gap-3">
      <View className="flex-row items-end justify-around">
        <NumberStepper label="Reps" value={reps} onChange={setReps} min={0} />
        <View className="w-24">
          <TextField
            label="Weight (kg)"
            value={weightKgText}
            onChangeText={setWeightKgText}
            keyboardType="decimal-pad"
          />
        </View>
        <NumberStepper
          label="RPE"
          value={rpe}
          onChange={setRpe}
          step={0.5}
          min={1}
          max={10}
          decimals={1}
        />
      </View>
      <Text className="text-xs text-text-muted dark:text-text-muted-dark">
        RPE = Rate of Perceived Exertion (1 = easy, 10 = couldn&apos;t do another rep).
      </Text>
    </View>
  );
}

function CardioLogFields({
  durationMinutesText,
  setDurationMinutesText,
  distanceKmText,
  setDistanceKmText,
}: {
  durationMinutesText: string;
  setDurationMinutesText: (v: string) => void;
  distanceKmText: string;
  setDistanceKmText: (v: string) => void;
}) {
  return (
    <View className="flex-row gap-3">
      <View className="flex-1">
        <TextField
          label="Duration (min)"
          value={durationMinutesText}
          onChangeText={setDurationMinutesText}
          keyboardType="decimal-pad"
        />
      </View>
      <View className="flex-1">
        <TextField
          label="Distance (km, optional)"
          value={distanceKmText}
          onChangeText={setDistanceKmText}
          keyboardType="decimal-pad"
        />
      </View>
    </View>
  );
}

function SessionExerciseCard({
  sessionId,
  exercise,
  isCardio,
  planExercise,
  logs,
}: {
  sessionId: string;
  exercise: Tables<'exercises'>;
  isCardio: boolean;
  planExercise: PlanExercise | null;
  logs: ExerciseLog[];
}) {
  const logSet = useLogSet();
  const readyToProgress = useReadyToProgress({
    workoutPlanExerciseId: planExercise?.id,
    targetRepsMax: planExercise?.target_reps_max ?? null,
    excludeSessionId: sessionId,
  });

  const lastLog = logs[logs.length - 1] ?? null;
  const [reps, setReps] = useState(lastLog?.reps ?? planExercise?.target_reps_max ?? 8);
  const [weightKgText, setWeightKgText] = useState(
    lastLog?.weight_kg != null ? String(lastLog.weight_kg) : '',
  );
  const [rpe, setRpe] = useState(lastLog?.rpe ?? 8);
  const [durationMinutesText, setDurationMinutesText] = useState(
    lastLog?.duration_seconds != null ? String(Math.round(lastLog.duration_seconds / 60)) : '',
  );
  const [distanceKmText, setDistanceKmText] = useState(
    lastLog?.distance_km != null ? String(lastLog.distance_km) : '',
  );
  const [justLogged, setJustLogged] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleLogSet() {
    setFormError(null);

    if (isCardio) {
      const durationMinutes = Number(durationMinutesText);
      if (!durationMinutes || durationMinutes <= 0) {
        setFormError('Enter a valid duration.');
        return;
      }
      logSet.mutate({
        workoutSessionId: sessionId,
        exercise,
        workoutPlanExerciseId: planExercise?.id ?? null,
        setNumber: logs.length + 1,
        durationSeconds: Math.round(durationMinutes * 60),
        distanceKm: distanceKmText ? Number(distanceKmText) : undefined,
      });
    } else {
      const weightKg = Number(weightKgText);
      if (weightKgText === '' || Number.isNaN(weightKg) || weightKg < 0) {
        setFormError('Enter a valid weight.');
        return;
      }
      logSet.mutate({
        workoutSessionId: sessionId,
        exercise,
        workoutPlanExerciseId: planExercise?.id ?? null,
        setNumber: logs.length + 1,
        reps,
        weightKg,
        rpe,
      });
    }
    setJustLogged(true);
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
      <View className="flex-row items-center gap-2">
        <Text className="text-base font-semibold text-text dark:text-text-dark">
          {exercise.name}
        </Text>
        {readyToProgress.data ? <Chip label="Ready to progress" variant="success" /> : null}
      </View>
      {planExercise && !isCardio ? (
        <Text className="text-sm text-text-muted dark:text-text-muted-dark">
          Target: {planExercise.target_sets} × {planExercise.target_reps_min}-
          {planExercise.target_reps_max}
        </Text>
      ) : null}
      {planExercise && isCardio && planExercise.target_duration_seconds ? (
        <Text className="text-sm text-text-muted dark:text-text-muted-dark">
          Target: {Math.round(planExercise.target_duration_seconds / 60)} min
        </Text>
      ) : null}

      {logs.length > 0 ? (
        <View className="gap-1">
          {logs.map((log) =>
            log.duration_seconds != null ? (
              <Text key={log.id} className="text-sm text-text-muted dark:text-text-muted-dark">
                Set {log.set_number}: {Math.round(log.duration_seconds / 60)} min
                {log.distance_km ? ` · ${log.distance_km} km` : ''}
              </Text>
            ) : (
              <Text key={log.id} className="text-sm text-text-muted dark:text-text-muted-dark">
                Set {log.set_number}: {log.reps} reps × {log.weight_kg} kg
                {log.rpe ? ` @ RPE ${log.rpe}` : ''}
              </Text>
            ),
          )}
        </View>
      ) : null}

      {isCardio ? (
        <CardioLogFields
          durationMinutesText={durationMinutesText}
          setDurationMinutesText={setDurationMinutesText}
          distanceKmText={distanceKmText}
          setDistanceKmText={setDistanceKmText}
        />
      ) : (
        <StrengthLogFields
          reps={reps}
          setReps={setReps}
          weightKgText={weightKgText}
          setWeightKgText={setWeightKgText}
          rpe={rpe}
          setRpe={setRpe}
        />
      )}

      {formError ? (
        <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
      ) : null}

      <Button label="Log set" onPress={handleLogSet} loading={logSet.isPending} />

      {justLogged && !isCardio ? (
        <RestTimer
          durationSeconds={planExercise?.target_rest_seconds ?? DEFAULT_AD_HOC_REST_SECONDS}
          autoStart
        />
      ) : null}
    </View>
  );
}

export default function ActiveWorkout() {
  useKeepAwake();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const { width } = useWindowDimensions();
  const isWide = width > MAX_CONTENT_WIDTH;
  const workoutSession = useWorkoutSession(sessionId);
  const finishSession = useFinishWorkoutSession();

  if (workoutSession.isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (workoutSession.error || !workoutSession.data) {
    return (
      <SafeAreaView className="flex-1 justify-center bg-background dark:bg-background-dark px-4">
        <ErrorState
          message="Couldn't load this workout."
          onRetry={() => workoutSession.refetch()}
        />
      </SafeAreaView>
    );
  }

  const session = workoutSession.data;
  const planExercises = session.workout_plan_day?.workout_plan_exercises ?? [];
  const logsByExercise = new Map<string, ExerciseLog[]>();
  for (const log of session.exercise_logs) {
    const existing = logsByExercise.get(log.exercise_id) ?? [];
    existing.push(log);
    logsByExercise.set(log.exercise_id, existing);
  }

  // Union: every planned exercise for the day, plus any distinct exercise
  // logged this session that wasn't already in the plan (ad-hoc additions).
  const exerciseRows: {
    exerciseId: string;
    exercise: Tables<'exercises'>;
    isCardio: boolean;
    planExercise: PlanExercise | null;
  }[] = planExercises.map((pe) => ({
    exerciseId: pe.exercise_id,
    exercise: pe.exercise,
    isCardio: pe.exercise.is_cardio,
    planExercise: pe,
  }));
  const plannedIds = new Set(planExercises.map((pe) => pe.exercise_id));
  for (const [exerciseId, logs] of logsByExercise) {
    if (!plannedIds.has(exerciseId)) {
      exerciseRows.push({
        exerciseId,
        exercise: logs[0].exercise,
        isCardio: logs[0].exercise.is_cardio,
        planExercise: null,
      });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <View
        className="flex-1"
        style={
          isWide ? { maxWidth: MAX_CONTENT_WIDTH, width: '100%', alignSelf: 'center' } : undefined
        }
      >
        <View className="flex-row items-center justify-between px-4 pt-2">
          <View className="flex-row items-center gap-3">
            <Text className="text-lg font-bold text-text dark:text-text-dark">Workout</Text>
            <ElapsedTimer startedAt={session.started_at} />
          </View>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerClassName="gap-4 px-4 pb-4 pt-2"
          showsVerticalScrollIndicator={false}
        >
          {exerciseRows.map((row) => (
            <SessionExerciseCard
              key={row.exerciseId}
              sessionId={sessionId!}
              exercise={row.exercise}
              isCardio={row.isCardio}
              planExercise={row.planExercise}
              logs={logsByExercise.get(row.exerciseId) ?? []}
            />
          ))}

          <Button
            label="Add exercise"
            variant="secondary"
            onPress={() => router.push(`/(tabs)/workouts/session/${sessionId}/add-exercise`)}
          />

          <Button
            label="Finish workout"
            onPress={() => {
              finishSession.finish(sessionId!);
              router.replace('/(tabs)/workouts');
            }}
            loading={finishSession.isPending}
          />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
