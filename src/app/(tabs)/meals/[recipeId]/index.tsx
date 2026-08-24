import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Image, Linking, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useRecipe, useRecipeSteps, useToggleFavorite } from '@/hooks/use-recipes';
import { useSignedUrl } from '@/hooks/use-signed-url';

export default function RecipeDetail() {
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const router = useRouter();
  const recipe = useRecipe(recipeId);
  const steps = useRecipeSteps(recipeId);
  const toggleFavorite = useToggleFavorite();
  const heroPhoto = useSignedUrl('recipe-photos', recipe.data?.hero_photo_url);

  if (recipe.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (recipe.error || !recipe.data) {
    return (
      <Screen>
        <ErrorState message="Couldn't load this recipe." onRetry={() => recipe.refetch()} />
      </Screen>
    );
  }

  const ingredients = (recipe.data.ingredients as { name: string; quantity: string }[]) ?? [];

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        {heroPhoto.data ? (
          <Image source={{ uri: heroPhoto.data }} className="h-48 w-full rounded-2xl" />
        ) : null}

        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 text-2xl font-bold text-text dark:text-text-dark">
            {recipe.data.title}
          </Text>
          <Button
            label={recipe.data.favorited ? '★ Favorited' : '☆ Favorite'}
            variant="secondary"
            onPress={() =>
              toggleFavorite.mutate({ id: recipe.data!.id, favorited: !recipe.data!.favorited })
            }
          />
        </View>

        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          {recipe.data.calories} kcal · {recipe.data.protein_g}p / {recipe.data.carb_g}c /{' '}
          {recipe.data.fat_g}f · {recipe.data.servings} serving
          {recipe.data.servings === 1 ? '' : 's'}
        </Text>
        <Text className="text-sm text-text-muted dark:text-text-muted-dark">
          {recipe.data.prep_time_minutes} min active · {recipe.data.total_time_minutes} min total
        </Text>

        {recipe.data.healthy_tags.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {recipe.data.healthy_tags.map((tag) => (
              <Chip key={tag} label={tag} variant="success" />
            ))}
          </View>
        ) : null}

        {ingredients.length > 0 ? (
          <View className="gap-2">
            <Text className="text-lg font-semibold text-text dark:text-text-dark">Ingredients</Text>
            {ingredients.map((ingredient, index) => (
              <Text key={index} className="text-base text-text dark:text-text-dark">
                • {ingredient.name}
                {ingredient.quantity ? ` — ${ingredient.quantity}` : ''}
              </Text>
            ))}
          </View>
        ) : null}

        {recipe.data.external_video_url ? (
          <Button
            label="Watch video"
            variant="secondary"
            onPress={() => Linking.openURL(recipe.data!.external_video_url!)}
          />
        ) : null}

        <View className="gap-3 pt-2">
          <Button
            label="Start cooking"
            onPress={() => router.push(`/(tabs)/meals/${recipe.data!.id}/cook`)}
            disabled={!steps.data || steps.data.length === 0}
          />
          <Button
            label="Add to today's plan"
            variant="secondary"
            onPress={() => router.push(`/(tabs)/meals/${recipe.data!.id}/assign`)}
          />
          <Button
            label={
              recipe.data.source_type === 'generated' ? 'Edit (creates a copy)' : 'Edit recipe'
            }
            variant="secondary"
            onPress={() => router.push(`/(tabs)/meals/${recipe.data!.id}/edit`)}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
