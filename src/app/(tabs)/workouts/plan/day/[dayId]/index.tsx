import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useReadyToProgress } from '@/hooks/use-workout-history';
import {
  useActiveWorkoutPlan,
  useDeletePlanExercise,
  useSwapPlanExerciseOrder,
  useUpdatePlanExercise,
} from '@/hooks/use-workout-plan';
import { suggestExerciseCount } from '@/lib/workout-plan';
import type { Tables } from '@/types/database.types';

type PlanExercise = Tables<'workout_plan_exercises'> & { exercise: Tables<'exercises'> };

function PlanExerciseCard({
  planExercise,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  targetUserId,
}: {
  planExercise: PlanExercise;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  targetUserId?: string;
}) {
  const isCardio = planExercise.exercise.is_cardio;
  const [expanded, setExpanded] = useState(false);
  const [sets, setSets] = useState(String(planExercise.target_sets ?? 3));
  const [repsMin, setRepsMin] = useState(String(planExercise.target_reps_min ?? 8));
  const [repsMax, setRepsMax] = useState(String(planExercise.target_reps_max ?? 12));
  const [rest, setRest] = useState(String(planExercise.target_rest_seconds ?? 90));
  const [durationMinutes, setDurationMinutes] = useState(
    String(planExercise.target_duration_seconds ? planExercise.target_duration_seconds / 60 : 20),
  );
  const [distanceKm, setDistanceKm] = useState(
    planExercise.target_distance_km != null ? String(planExercise.target_distance_km) : '',
  );
  const [notes, setNotes] = useState(planExercise.notes ?? '');

  const readyToProgress = useReadyToProgress({
    workoutPlanExerciseId: planExercise.id,
    targetRepsMax: planExercise.target_reps_max,
  });
  const updatePlanExercise = useUpdatePlanExercise(targetUserId);
  const deletePlanExercise = useDeletePlanExercise(targetUserId);

  async function handleSave() {
    if (isCardio) {
      await updatePlanExercise.mutateAsync({
        id: planExercise.id,
        updates: {
          target_duration_seconds: Math.round(Number(durationMinutes) * 60),
          target_distance_km: distanceKm ? Number(distanceKm) : null,
          notes: notes.trim() || null,
        },
      });
    } else {
      await updatePlanExercise.mutateAsync({
        id: planExercise.id,
        updates: {
          target_sets: Number(sets),
          target_reps_min: Number(repsMin),
          target_reps_max: Number(repsMax),
          target_rest_seconds: Number(rest),
          notes: notes.trim() || null,
        },
      });
    }
    setExpanded(false);
  }

  return (
    <Card>
      <View className="flex-row items-start justify-between gap-2">
        <Pressable className="flex-1 gap-1" onPress={() => setExpanded((current) => !current)}>
          <View className="flex-row items-center gap-2">
            <Text className="text-base font-semibold text-text dark:text-text-dark">
              {planExercise.exercise.name}
            </Text>
            {readyToProgress.data ? <Chip label="Ready to progress" variant="success" /> : null}
          </View>
          {isCardio ? (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {planExercise.target_duration_seconds
                ? `${Math.round(planExercise.target_duration_seconds / 60)} min`
                : 'No target set'}
              {planExercise.target_distance_km ? ` · ${planExercise.target_distance_km} km` : ''}
            </Text>
          ) : (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {planExercise.target_sets} × {planExercise.target_reps_min}-
              {planExercise.target_reps_max} · {planExercise.target_rest_seconds}s rest
            </Text>
          )}
          {planExercise.notes ? (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {planExercise.notes}
            </Text>
          ) : null}
        </Pressable>
        <View className="gap-1">
          <Button label="↑" variant="secondary" onPress={onMoveUp} disabled={isFirst} />
          <Button label="↓" variant="secondary" onPress={onMoveDown} disabled={isLast} />
        </View>
      </View>

      {expanded ? (
        <View className="mt-3 gap-3 border-t border-border pt-3 dark:border-border-dark">
          {isCardio ? (
            <View className="flex-row gap-3">
              <View className="flex-1">
                <TextField
                  label="Target duration (min)"
                  value={durationMinutes}
                  onChangeText={setDurationMinutes}
                  keyboardType="number-pad"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label="Target distance (km, optional)"
                  value={distanceKm}
                  onChangeText={setDistanceKm}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          ) : (
            <>
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <TextField
                    label="Sets"
                    value={sets}
                    onChangeText={setSets}
                    keyboardType="number-pad"
                  />
                </View>
                <View className="flex-1">
                  <TextField
                    label="Min reps"
                    value={repsMin}
                    onChangeText={setRepsMin}
                    keyboardType="number-pad"
                  />
                </View>
                <View className="flex-1">
                  <TextField
                    label="Max reps"
                    value={repsMax}
                    onChangeText={setRepsMax}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
              <TextField
                label="Rest (seconds)"
                value={rest}
                onChangeText={setRest}
                keyboardType="number-pad"
              />
            </>
          )}
          <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button label="Save" onPress={handleSave} loading={updatePlanExercise.isPending} />
            </View>
            <View className="flex-1">
              <Button
                label="Delete"
                variant="destructive"
                onPress={() => deletePlanExercise.mutate(planExercise.id)}
                loading={deletePlanExercise.isPending}
              />
            </View>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

export default function PlanDayEditor() {
  const { dayId, targetUserId } = useLocalSearchParams<{
    dayId: string;
    targetUserId?: string;
  }>();
  const router = useRouter();
  const activePlan = useActiveWorkoutPlan(targetUserId);
  const swapOrder = useSwapPlanExerciseOrder(targetUserId);
  const [sessionMinutes, setSessionMinutes] = useState('');

  if (activePlan.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (activePlan.error || !activePlan.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load your plan." onRetry={() => activePlan.refetch()} />
      </Screen>
    );
  }

  const day = activePlan.data.workout_plan_days.find((d) => d.id === dayId);
  if (!day) {
    return (
      <Screen>
        <ErrorState message="Couldn't find this day." />
      </Screen>
    );
  }

  const exercises = day.workout_plan_exercises;
  const suggestedCount = sessionMinutes ? suggestExerciseCount(Number(sessionMinutes)) : null;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">{day.label}</Text>

        <TextField
          label="Session length (min, optional)"
          value={sessionMinutes}
          onChangeText={setSessionMinutes}
          keyboardType="number-pad"
          placeholder="45"
        />
        {suggestedCount ? (
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            For {sessionMinutes} minutes, ~{suggestedCount} exercises is a good target (you&apos;ve
            added {exercises.length}).
          </Text>
        ) : null}

        <View className="gap-3">
          {exercises.map((planExercise, index) => (
            <PlanExerciseCard
              key={planExercise.id}
              planExercise={planExercise}
              isFirst={index === 0}
              isLast={index === exercises.length - 1}
              targetUserId={targetUserId}
              onMoveUp={() =>
                swapOrder.mutate({
                  exerciseA: { id: planExercise.id, order: planExercise.exercise_order },
                  exerciseB: {
                    id: exercises[index - 1].id,
                    order: exercises[index - 1].exercise_order,
                  },
                })
              }
              onMoveDown={() =>
                swapOrder.mutate({
                  exerciseA: { id: planExercise.id, order: planExercise.exercise_order },
                  exerciseB: {
                    id: exercises[index + 1].id,
                    order: exercises[index + 1].exercise_order,
                  },
                })
              }
            />
          ))}
        </View>

        <Button
          label="Add exercise"
          onPress={() =>
            router.push({
              pathname: '/(tabs)/workouts/plan/day/[dayId]/add-exercise',
              params: { dayId, ...(targetUserId ? { targetUserId } : {}) },
            })
          }
        />
      </ScrollView>
    </Screen>
  );
}
