import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { NumberStepper } from '@/components/ui/number-stepper';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useExercises } from '@/hooks/use-exercises';
import { useLogSet } from '@/hooks/use-workout-session';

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

export default function AddSessionExercise() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const [isCardio, setIsCardio] = useState(false);
  const [muscleGroup, setMuscleGroup] = useState<string | undefined>(undefined);
  const exercises = useExercises({ muscleGroup: isCardio ? undefined : muscleGroup, isCardio });
  const logSet = useLogSet();

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [reps, setReps] = useState(8);
  const [weightKgText, setWeightKgText] = useState('');
  const [rpe, setRpe] = useState(8);
  const [durationMinutesText, setDurationMinutesText] = useState('');
  const [distanceKmText, setDistanceKmText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  function handleLogSet() {
    const selectedExercise = exercises.data?.find((exercise) => exercise.id === selectedExerciseId);
    if (!selectedExercise) return;
    setFormError(null);

    if (isCardio) {
      const durationMinutes = Number(durationMinutesText);
      if (!durationMinutes || durationMinutes <= 0) {
        setFormError('Enter a valid duration.');
        return;
      }
      logSet.mutate({
        workoutSessionId: sessionId!,
        exercise: selectedExercise,
        workoutPlanExerciseId: null,
        setNumber: 1,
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
        workoutSessionId: sessionId!,
        exercise: selectedExercise,
        workoutPlanExerciseId: null,
        setNumber: 1,
        reps,
        weightKg,
        rpe,
      });
    }
    router.back();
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
            ) : (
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
            )}
            {formError ? (
              <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
            ) : null}
            <Button label="Log set" onPress={handleLogSet} loading={logSet.isPending} />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
