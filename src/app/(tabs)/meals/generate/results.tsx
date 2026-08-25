import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useCreateRecipe } from '@/hooks/use-recipes';
import { useEnsureTodayMealPlanDay, useUpsertMealPlanEntry } from '@/hooks/use-today-meal-plan';
import { invokeEdgeFunction } from '@/lib/edge-functions';
import { bucketizePrepTimeMinutes } from '@/lib/recipes';

type Macros = { protein_g: number; carb_g: number; fat_g: number };
type IngredientRef = { name: string; quantity: string };
type GeneratedStep = { order: number; text: string };
type MatchQuality = 'exact' | 'close' | 'best_available';

type GeneratedMeal = {
  meal_slot_id: string;
  title: string;
  calories: number;
  macros: Macros;
  prep_time_minutes: number;
  total_time_minutes: number;
  servings: number;
  ingredients_used: IngredientRef[];
  ingredients_to_buy: IngredientRef[];
  steps: GeneratedStep[];
  healthy_tags: string[];
  match_quality: MatchQuality;
};

const MATCH_LABEL: Record<MatchQuality, string> = {
  exact: 'Exact match',
  close: 'Close match',
  best_available: 'Best available',
};

const MATCH_VARIANT: Record<MatchQuality, 'success' | 'info' | 'warning'> = {
  exact: 'success',
  close: 'info',
  best_available: 'warning',
};

export default function GenerateResults() {
  const router = useRouter();
  const { request, targetUserId } = useLocalSearchParams<{
    request: string;
    targetUserId?: string;
  }>();
  const createRecipe = useCreateRecipe(targetUserId);
  const ensureTodayMealPlanDay = useEnsureTodayMealPlanDay(targetUserId);
  const upsertMealPlanEntry = useUpsertMealPlanEntry(targetUserId);

  const [requestPayload] = useState(() => JSON.parse(request));
  const [meals, setMeals] = useState<GeneratedMeal[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [regeneratingSlotId, setRegeneratingSlotId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function generate(payload: Record<string, unknown>) {
    const data = await invokeEdgeFunction<{ ok: true; meals: GeneratedMeal[] }>(
      'generate-meal-plan',
      payload,
    );
    return data.meals;
  }

  useEffect(() => {
    setLoading(true);
    setError(null);
    generate(requestPayload)
      .then(setMeals)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't generate a meal plan."),
      )
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRegenerateSlot(slotId: string) {
    setRegeneratingSlotId(slotId);
    setError(null);
    try {
      const slot = requestPayload.meal_slots.find((s: { id: string }) => s.id === slotId);
      const [newMeal] = await generate({ ...requestPayload, meal_slots: [slot] });
      setMeals((current) =>
        current ? current.map((meal) => (meal.meal_slot_id === slotId ? newMeal : meal)) : current,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't regenerate that meal.");
    } finally {
      setRegeneratingSlotId(null);
    }
  }

  async function handleAccept() {
    if (!meals) return;
    setSaving(true);
    setError(null);
    try {
      const day = await ensureTodayMealPlanDay.mutateAsync();

      for (const meal of meals) {
        const recipe = await createRecipe.mutateAsync({
          recipe: {
            title: meal.title,
            source_type: 'generated',
            calories: meal.calories,
            protein_g: meal.macros.protein_g,
            carb_g: meal.macros.carb_g,
            fat_g: meal.macros.fat_g,
            prep_time_minutes: meal.prep_time_minutes,
            total_time_minutes: meal.total_time_minutes,
            prep_time_bucket: bucketizePrepTimeMinutes(meal.prep_time_minutes),
            servings: meal.servings,
            ingredients: meal.ingredients_used,
            healthy_tags: meal.healthy_tags,
            match_quality: meal.match_quality,
          },
          steps: meal.steps.map((step) => ({
            step_order: step.order,
            step_text: step.text,
          })),
        });

        await upsertMealPlanEntry.mutateAsync({
          mealPlanDayId: day.id,
          mealSlotId: meal.meal_slot_id,
          recipeId: recipe.id,
          ingredientsToBuy: meal.ingredients_to_buy,
        });
      }

      if (targetUserId) {
        router.replace(`/(tabs)/settings/clients/${targetUserId}`);
      } else {
        router.replace('/(tabs)/meals');
      }
    } catch {
      setError("Couldn't save your meal plan. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator />
          <Text className="text-base text-text-muted dark:text-text-muted-dark">
            Generating your meals...
          </Text>
        </View>
      </Screen>
    );
  }

  if (error && !meals) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">
          {targetUserId ? "Client's meals" : "Today's meals"}
        </Text>

        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        {meals?.map((meal) => (
          <Card key={meal.meal_slot_id}>
            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-lg font-semibold text-text dark:text-text-dark">
                  {meal.title}
                </Text>
                <Chip
                  label={MATCH_LABEL[meal.match_quality]}
                  variant={MATCH_VARIANT[meal.match_quality]}
                />
              </View>
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                {meal.calories} kcal · {meal.macros.protein_g}p / {meal.macros.carb_g}c /{' '}
                {meal.macros.fat_g}f · {meal.prep_time_minutes} min active
              </Text>
              {meal.ingredients_to_buy.length > 0 ? (
                <Text className="text-sm text-warning dark:text-warning-dark">
                  Buy: {meal.ingredients_to_buy.map((i) => i.name).join(', ')}
                </Text>
              ) : null}
              <Button
                label="Regenerate this meal"
                variant="secondary"
                onPress={() => handleRegenerateSlot(meal.meal_slot_id)}
                loading={regeneratingSlotId === meal.meal_slot_id}
              />
            </View>
          </Card>
        ))}

        <Button label="Accept & save today's meals" onPress={handleAccept} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
