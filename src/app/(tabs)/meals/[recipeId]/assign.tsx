import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useMealSlots } from '@/hooks/use-meal-slots';
import { useEnsureTodayMealPlanDay, useUpsertMealPlanEntry } from '@/hooks/use-today-meal-plan';

export default function AssignRecipe() {
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const router = useRouter();
  const mealSlots = useMealSlots();
  const ensureTodayMealPlanDay = useEnsureTodayMealPlanDay();
  const upsertMealPlanEntry = useUpsertMealPlanEntry();

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (!selectedSlotId) return;
    setSaving(true);
    setError(null);
    try {
      const day = await ensureTodayMealPlanDay.mutateAsync();
      await upsertMealPlanEntry.mutateAsync({
        mealPlanDayId: day.id,
        mealSlotId: selectedSlotId,
        recipeId: recipeId!,
      });
      router.replace('/(tabs)/meals');
    } catch {
      setError("Couldn't add this recipe to today's plan. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (mealSlots.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (mealSlots.error) {
    return (
      <Screen>
        <ErrorState message="Couldn't load your meal times." onRetry={() => mealSlots.refetch()} />
      </Screen>
    );
  }

  if (!mealSlots.data || mealSlots.data.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="No meal times yet"
          message="Add a meal time before assigning a recipe to it."
          actionLabel="Add meal times"
          onAction={() => router.push('/(tabs)/meals/slots')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-xl font-bold text-text dark:text-text-dark">
          Which meal is this for?
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {mealSlots.data.map((slot) => (
            <Chip
              key={slot.id}
              label={`${slot.label} (${slot.slot_time.slice(0, 5)})`}
              variant={selectedSlotId === slot.id ? 'selected' : 'default'}
              onPress={() => setSelectedSlotId(slot.id)}
            />
          ))}
        </View>

        {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}

        <Button
          label="Add to today"
          onPress={handleConfirm}
          loading={saving}
          disabled={!selectedSlotId}
        />
      </ScrollView>
    </Screen>
  );
}
