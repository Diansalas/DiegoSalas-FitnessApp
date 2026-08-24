import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { NumberStepper } from '@/components/ui/number-stepper';
import { RestTimer } from '@/components/ui/rest-timer';
import { useReadyToProgress } from '@/hooks/use-workout-history';
import { useFinishWorkoutSession, useLogSet, useWorkoutSession } from '@/hooks/use-workout-session';
import { DEFAULT_AD_HOC_REST_SECONDS } from '@/lib/workout-plan';
import type { Tables } from '@/types/database.types';

type ExerciseLog = Tables<'exercise_logs'> & { exercise: Tables<'exercises'> };
type PlanExercise = Tables<'workout_plan_exercises'> & { exercise: Tables<'exercises'> };

function SessionExerciseCard({
  sessionId,
  exerciseId,
  exerciseName,
  planExercise,
  logs,
}: {
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  planExercise: PlanExercise | null;
  logs: ExerciseLog[];
}) {
  const logSet = useLogSet();
  const readyToProgress = useReadyToProgress({
    workoutPlanExerciseId: planExercise?.id,
    targetRepsMax: planExercise?.target_reps_max ?? 0,
    excludeSessionId: sessionId,
  });

  const lastLog = logs[logs.length - 1] ?? null;
  const [reps, setReps] = useState(lastLog?.reps ?? planExercise?.target_reps_max ?? 8);
  const [weightKg, setWeightKg] = useState(lastLog?.weight_kg ?? 0);
  const [rpe, setRpe] = useState(lastLog?.rpe ?? 8);
  const [justLogged, setJustLogged] = useState(false);

  async function handleLogSet() {
    await logSet.mutateAsync({
      workoutSessionId: sessionId,
      exerciseId,
      workoutPlanExerciseId: planExercise?.id ?? null,
      setNumber: logs.length + 1,
      reps,
      weightKg,
      rpe,
    });
    setJustLogged(true);
  }

  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
      <View className="flex-row items-center gap-2">
        <Text className="text-base font-semibold text-text dark:text-text-dark">
          {exerciseName}
        </Text>
        {readyToProgress.data ? <Chip label="Ready to progress" variant="success" /> : null}
      </View>
      {planExercise ? (
        <Text className="text-sm text-text-muted dark:text-text-muted-dark">
          Target: {planExercise.target_sets} × {planExercise.target_reps_min}-
          {planExercise.target_reps_max}
        </Text>
      ) : null}

      {logs.length > 0 ? (
        <View className="gap-1">
          {logs.map((log) => (
            <Text key={log.id} className="text-sm text-text-muted dark:text-text-muted-dark">
              Set {log.set_number}: {log.reps} reps × {log.weight_kg} kg
              {log.rpe ? ` @ RPE ${log.rpe}` : ''}
            </Text>
          ))}
        </View>
      ) : null}

      <View className="flex-row justify-around">
        <NumberStepper label="Reps" value={reps} onChange={setReps} min={0} />
        <NumberStepper
          label="Weight (kg)"
          value={weightKg}
          onChange={setWeightKg}
          step={2.5}
          min={0}
          decimals={1}
        />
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

      <Button label="Log set" onPress={handleLogSet} loading={logSet.isPending} />

      {justLogged ? (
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
    exerciseName: string;
    planExercise: PlanExercise | null;
  }[] = planExercises.map((pe) => ({
    exerciseId: pe.exercise_id,
    exerciseName: pe.exercise.name,
    planExercise: pe,
  }));
  const plannedIds = new Set(planExercises.map((pe) => pe.exercise_id));
  for (const [exerciseId, logs] of logsByExercise) {
    if (!plannedIds.has(exerciseId)) {
      exerciseRows.push({ exerciseId, exerciseName: logs[0].exercise.name, planExercise: null });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <View className="flex-row items-center justify-between px-4 pt-2">
        <Text className="text-lg font-bold text-text dark:text-text-dark">Workout</Text>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color="#71717a" />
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
            exerciseId={row.exerciseId}
            exerciseName={row.exerciseName}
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
          onPress={async () => {
            await finishSession.mutateAsync(sessionId!);
            router.replace('/(tabs)/workouts');
          }}
          loading={finishSession.isPending}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
