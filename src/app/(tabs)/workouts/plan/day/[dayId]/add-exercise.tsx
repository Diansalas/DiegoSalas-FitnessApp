import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useExercises } from '@/hooks/use-exercises';
import { useActiveWorkoutPlan, useAddPlanExercise } from '@/hooks/use-workout-plan';

const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'full_body',
];

export default function AddPlanExercise() {
  const { dayId, targetUserId } = useLocalSearchParams<{
    dayId: string;
    targetUserId?: string;
  }>();
  const router = useRouter();
  const activePlan = useActiveWorkoutPlan(targetUserId);
  const [isCardio, setIsCardio] = useState(false);
  const [muscleGroup, setMuscleGroup] = useState<string | undefined>(undefined);
  const exercises = useExercises({ muscleGroup: isCardio ? undefined : muscleGroup, isCardio });
  const addPlanExercise = useAddPlanExercise(targetUserId);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [sets, setSets] = useState('3');
  const [repsMin, setRepsMin] = useState('8');
  const [repsMax, setRepsMax] = useState('12');
  const [rest, setRest] = useState('90');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [distanceKm, setDistanceKm] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const day = activePlan.data?.workout_plan_days.find((d) => d.id === dayId);

  async function handleAdd() {
    if (!selectedExerciseId || !day) return;
    setFormError(null);

    const nextOrder =
      day.workout_plan_exercises.reduce((max, e) => Math.max(max, e.exercise_order), 0) + 1;

    if (isCardio) {
      const durationMinutesNum = Number(durationMinutes);
      if (!durationMinutesNum || durationMinutesNum <= 0) {
        setFormError('Enter a valid target duration.');
        return;
      }
      try {
        await addPlanExercise.mutateAsync({
          workout_plan_day_id: dayId!,
          exercise_id: selectedExerciseId,
          exercise_order: nextOrder,
          target_duration_seconds: Math.round(durationMinutesNum * 60),
          target_distance_km: distanceKm ? Number(distanceKm) : null,
          notes: notes.trim() || null,
        });
        router.back();
      } catch {
        setFormError('Could not add this exercise. Please try again.');
      }
      return;
    }

    const setsNum = Number(sets);
    const repsMinNum = Number(repsMin);
    const repsMaxNum = Number(repsMax);
    const restNum = Number(rest);
    if (!setsNum || !repsMinNum || !repsMaxNum || restNum < 0 || repsMaxNum < repsMinNum) {
      setFormError('Enter valid sets, reps, and rest values.');
      return;
    }

    try {
      await addPlanExercise.mutateAsync({
        workout_plan_day_id: dayId!,
        exercise_id: selectedExerciseId,
        exercise_order: nextOrder,
        target_sets: setsNum,
        target_reps_min: repsMinNum,
        target_reps_max: repsMaxNum,
        target_rest_seconds: restNum,
        notes: notes.trim() || null,
      });
      router.back();
    } catch {
      setFormError('Could not add this exercise. Please try again.');
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <View className="flex-row gap-2">
          <Chip
            label="Strength"
            variant={!isCardio ? 'selected' : 'default'}
            onPress={() => {
              setIsCardio(false);
              setSelectedExerciseId(null);
            }}
          />
          <Chip
            label="Cardio"
            variant={isCardio ? 'selected' : 'default'}
            onPress={() => {
              setIsCardio(true);
              setSelectedExerciseId(null);
            }}
          />
        </View>

        {!isCardio ? (
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="All"
              variant={!muscleGroup ? 'selected' : 'default'}
              onPress={() => setMuscleGroup(undefined)}
            />
            {MUSCLE_GROUPS.map((group) => (
              <Chip
                key={group}
                label={group.replace('_', ' ')}
                variant={muscleGroup === group ? 'selected' : 'default'}
                onPress={() => setMuscleGroup(group)}
              />
            ))}
          </View>
        ) : null}

        {exercises.isLoading ? (
          <ActivityIndicator />
        ) : exercises.error ? (
          <ErrorState message="Couldn't load exercises." onRetry={() => exercises.refetch()} />
        ) : exercises.data && exercises.data.length === 0 ? (
          <EmptyState title="No exercises match" message="Try a different muscle group filter." />
        ) : (
          <View className="gap-3">
            {exercises.data?.map((exercise) => (
              <Card
                key={exercise.id}
                variant="solid"
                onPress={() => setSelectedExerciseId(exercise.id)}
                className={
                  selectedExerciseId === exercise.id
                    ? 'border-primary dark:border-primary-dark'
                    : ''
                }
              >
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  {exercise.name}
                </Text>
                {!isCardio ? (
                  <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                    {exercise.muscle_group.replace('_', ' ')}
                  </Text>
                ) : null}
              </Card>
            ))}
          </View>
        )}

        {selectedExerciseId ? (
          <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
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
            {formError ? (
              <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
            ) : null}
            <Button label="Add to day" onPress={handleAdd} loading={addPlanExercise.isPending} />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
