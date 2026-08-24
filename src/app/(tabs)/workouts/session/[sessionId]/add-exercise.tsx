import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { NumberStepper } from '@/components/ui/number-stepper';
import { Screen } from '@/components/ui/screen';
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
  const [muscleGroup, setMuscleGroup] = useState<string | undefined>(undefined);
  const exercises = useExercises({ muscleGroup });
  const logSet = useLogSet();

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [reps, setReps] = useState(8);
  const [weightKg, setWeightKg] = useState(0);
  const [rpe, setRpe] = useState(8);

  async function handleLogSet() {
    if (!selectedExerciseId) return;
    await logSet.mutateAsync({
      workoutSessionId: sessionId!,
      exerciseId: selectedExerciseId,
      workoutPlanExerciseId: null,
      setNumber: 1,
      reps,
      weightKg,
      rpe,
    });
    router.back();
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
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

        {exercises.isLoading ? (
          <ActivityIndicator />
        ) : exercises.error ? (
          <ErrorState message="Couldn't load exercises." onRetry={() => exercises.refetch()} />
        ) : (
          <View className="gap-3">
            {exercises.data?.map((exercise) => (
              <Card
                key={exercise.id}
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
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  {exercise.muscle_group.replace('_', ' ')}
                </Text>
              </Card>
            ))}
          </View>
        )}

        {selectedExerciseId ? (
          <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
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
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
