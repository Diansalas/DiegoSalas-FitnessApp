import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useExercise } from '@/hooks/use-exercises';

export default function ExerciseDetail() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const router = useRouter();
  const exercise = useExercise(exerciseId);

  if (exercise.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (exercise.error || !exercise.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load this exercise." onRetry={() => exercise.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">
          {exercise.data.name}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          <Chip label={exercise.data.muscle_group.replace('_', ' ')} />
          {exercise.data.equipment.map((item) => (
            <Chip key={item} label={item} variant="info" />
          ))}
        </View>

        {!exercise.data.demo_video_url ? (
          <EmptyState
            title="No demo video yet"
            message="Video demonstrations will be added over time."
          />
        ) : null}

        <View className="gap-2">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">Instructions</Text>
          <Text className="text-base leading-relaxed text-text dark:text-text-dark">
            {exercise.data.instructions}
          </Text>
        </View>

        {(() => {
          // supabase-js infers this self-referencing embed as an array even
          // though substitute_exercise_id is a single-row FK.
          const substitute = exercise.data.substitute[0];
          return substitute ? (
            <Card onPress={() => router.push(`/(tabs)/workouts/library/${substitute.id}`)}>
              <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
                Substitute
              </Text>
              <Text className="mt-1 text-base font-semibold text-text dark:text-text-dark">
                {substitute.name}
              </Text>
            </Card>
          ) : null;
        })()}
      </ScrollView>
    </Screen>
  );
}
