import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useLatestReviewedFridgeScan } from '@/hooks/use-fridge-scan';
import { useMealSlots } from '@/hooks/use-meal-slots';
import { useProfile } from '@/hooks/use-profile';

const TIME_BUDGET_OPTIONS = [10, 15, 30, 45, 60] as const;
const UNIT_OPTIONS = ['g', 'kg', 'lb', 'oz', 'ml', 'L', 'portions', 'pieces'] as const;

type IngredientRow = { key: string; name: string; quantity: string };

// targetUserId is only ever present when a coach reaches this screen from
// a client's detail page (settings/clients/[clientId]) -- absent for the
// normal self-use path, which behaves exactly as before.
export default function GenerateIndex() {
  const router = useRouter();
  const { targetUserId } = useLocalSearchParams<{ targetUserId?: string }>();
  const profile = useProfile(targetUserId);
  const mealSlots = useMealSlots(targetUserId);
  const fridgeScan = useLatestReviewedFridgeScan();

  const [manualIngredients, setManualIngredients] = useState<IngredientRow[]>([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<(typeof UNIT_OPTIONS)[number]>('g');
  const [timeBudget, setTimeBudget] = useState<(typeof TIME_BUDGET_OPTIONS)[number]>(30);
  const [formError, setFormError] = useState<string | null>(null);

  function addIngredient() {
    if (!name.trim()) return;
    const combinedQuantity = quantity.trim() ? `${quantity.trim()} ${unit}` : '';
    setManualIngredients((current) => [
      ...current,
      { key: `${Date.now()}`, name: name.trim(), quantity: combinedQuantity },
    ]);
    setName('');
    setQuantity('');
  }

  function removeIngredient(key: string) {
    setManualIngredients((current) => current.filter((row) => row.key !== key));
  }

  function handleGenerate() {
    setFormError(null);
    if (!profile.data?.calorie_target) {
      setFormError(
        targetUserId
          ? "This client hasn't set up their nutrition targets yet. Ask them to open Meals > Targets first."
          : 'Set up your nutrition targets first, in Meals > Targets.',
      );
      return;
    }
    if (!mealSlots.data?.length) {
      setFormError(
        targetUserId
          ? "This client hasn't set up meal times yet. Ask them to open Meals > Meal Times first."
          : 'Add at least one meal time first, in Meals > Meal Times.',
      );
      return;
    }

    const slots = mealSlots.data;
    const evenShare = 100 / slots.length;
    const requestSlots = slots.map((slot) => {
      const percentage = slot.calorie_percentage ?? evenShare;
      return {
        id: slot.id,
        label: slot.label,
        slot_time: slot.slot_time,
        target_calories: Math.round((profile.data!.calorie_target! * percentage) / 100),
      };
    });

    const fridgeIngredients =
      (fridgeScan.data?.reviewed_ingredients as { name: string; quantity: string }[] | null) ?? [];
    const ingredientsAvailable = [
      ...manualIngredients.map(({ name: n, quantity: q }) => ({ name: n, quantity: q || null })),
      ...fridgeIngredients,
    ];

    const requestPayload = {
      daily_target: {
        calorie_target: profile.data.calorie_target,
        protein_g: profile.data.protein_g_target ?? 0,
        carb_g: profile.data.carb_g_target ?? 0,
        fat_g: profile.data.fat_g_target ?? 0,
      },
      meal_slots: requestSlots,
      ingredients_available: ingredientsAvailable,
      pantry_staples: (profile.data.pantry_staples as string[] | null) ?? undefined,
      time_budget_minutes: timeBudget,
      dietary_restrictions: profile.data.dietary_restrictions,
    };

    router.push({
      pathname: '/(tabs)/meals/generate/results',
      params: {
        request: JSON.stringify(requestPayload),
        ...(targetUserId ? { targetUserId } : {}),
      },
    });
  }

  const loading = profile.isLoading || mealSlots.isLoading;

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (profile.error || mealSlots.error) {
    return (
      <Screen>
        <ErrorState
          message="Couldn't load your meal setup."
          onRetry={() => {
            profile.refetch();
            mealSlots.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">
          Generate today&apos;s meals
        </Text>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Ingredients you have (optional)
          </Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField label="" value={name} onChangeText={setName} placeholder="Ingredient" />
            </View>
            <View className="w-20">
              <TextField
                label=""
                value={quantity}
                onChangeText={setQuantity}
                placeholder="Qty"
                keyboardType="numeric"
              />
            </View>
            <Button label="Add" variant="secondary" onPress={addIngredient} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {UNIT_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={option}
                variant={unit === option ? 'selected' : 'default'}
                onPress={() => setUnit(option)}
              />
            ))}
          </View>
          {manualIngredients.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {manualIngredients.map((row) => (
                <Chip
                  key={row.key}
                  label={`${row.name}${row.quantity ? ` (${row.quantity})` : ''} ✕`}
                  onPress={() => removeIngredient(row.key)}
                />
              ))}
            </View>
          ) : null}
        </View>

        {!targetUserId ? (
          <View className="gap-2">
            <Text className="text-sm font-medium text-text dark:text-text-dark">
              From your fridge
            </Text>
            {fridgeScan.data?.reviewed_ingredients &&
            (fridgeScan.data.reviewed_ingredients as unknown[]).length > 0 ? (
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                Using {(fridgeScan.data.reviewed_ingredients as unknown[]).length} ingredient(s)
                from your last fridge scan.
              </Text>
            ) : (
              <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                No reviewed fridge scan yet.
              </Text>
            )}
            <Button
              label="Scan your fridge"
              variant="secondary"
              onPress={() => router.push('/(tabs)/meals/generate/fridge-scan')}
            />
          </View>
        ) : null}

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Time budget</Text>
          <View className="flex-row flex-wrap gap-2">
            {TIME_BUDGET_OPTIONS.map((minutes) => (
              <Chip
                key={minutes}
                label={minutes === 60 ? '60+ min' : `${minutes} min`}
                variant={timeBudget === minutes ? 'selected' : 'default'}
                onPress={() => setTimeBudget(minutes)}
              />
            ))}
          </View>
        </View>

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}
        <Button label="Generate" onPress={handleGenerate} />
      </ScrollView>
    </Screen>
  );
}
