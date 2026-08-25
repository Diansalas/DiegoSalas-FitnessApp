import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useExercises } from '@/hooks/use-exercises';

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

export default function ExerciseLibrary() {
  const router = useRouter();
  const [isCardio, setIsCardio] = useState(false);
  const [muscleGroup, setMuscleGroup] = useState<string | undefined>(undefined);
  const exercises = useExercises({ muscleGroup: isCardio ? undefined : muscleGroup, isCardio });

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Exercise Library</Text>

        <View className="flex-row gap-2">
          <Chip
            label="Strength"
            variant={!isCardio ? 'selected' : 'default'}
            onPress={() => setIsCardio(false)}
          />
          <Chip
            label="Cardio"
            variant={isCardio ? 'selected' : 'default'}
            onPress={() => setIsCardio(true)}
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
        ) : exercises.data && exercises.data.length > 0 ? (
          <View className="gap-3">
            {exercises.data.map((exercise) => (
              <Card
                key={exercise.id}
                variant="solid"
                onPress={() => router.push(`/(tabs)/workouts/library/${exercise.id}`)}
              >
                <Text className="text-base font-semibold text-text dark:text-text-dark">
                  {exercise.name}
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  {isCardio ? '' : `${exercise.muscle_group.replace('_', ' ')} · `}
                  {exercise.equipment.join(', ')}
                </Text>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState title="No exercises found" message="Try a different muscle group filter." />
        )}
      </ScrollView>
    </Screen>
  );
}
