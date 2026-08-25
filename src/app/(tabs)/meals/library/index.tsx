import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useRecipes } from '@/hooks/use-recipes';

export default function RecipeLibrary() {
  const router = useRouter();
  const recipes = useRecipes();

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center justify-between">
          <Text className="text-2xl font-bold text-text dark:text-text-dark">Recipes</Text>
          <Button
            label="Add recipe"
            variant="secondary"
            onPress={() => router.push('/(tabs)/meals/library/add')}
          />
        </View>

        {recipes.isLoading ? (
          <ActivityIndicator />
        ) : recipes.error ? (
          <ErrorState message="Couldn't load your recipes." onRetry={() => recipes.refetch()} />
        ) : recipes.data && recipes.data.length > 0 ? (
          <View className="gap-3">
            {recipes.data.map((recipe) => (
              <Card
                key={recipe.id}
                variant="solid"
                onPress={() => router.push(`/(tabs)/meals/${recipe.id}`)}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-1 gap-1">
                    <Text className="text-base font-semibold text-text dark:text-text-dark">
                      {recipe.favorited ? '★ ' : ''}
                      {recipe.title}
                    </Text>
                    <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                      {recipe.calories} kcal · {recipe.prep_time_minutes} min active
                    </Text>
                  </View>
                  {recipe.source_type === 'generated' ? <Chip label="Generated" /> : null}
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            title="No recipes yet"
            message="Generate your first meal plan or add your own recipe."
            actionLabel="Add a recipe"
            onAction={() => router.push('/(tabs)/meals/library/add')}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
