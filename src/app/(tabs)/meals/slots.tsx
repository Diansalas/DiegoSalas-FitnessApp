import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useCreateMealSlot, useDeleteMealSlot, useMealSlots } from '@/hooks/use-meal-slots';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export default function MealSlots() {
  const mealSlots = useMealSlots();
  const createMealSlot = useCreateMealSlot();
  const deleteMealSlot = useDeleteMealSlot();

  const [label, setLabel] = useState('');
  const [time, setTime] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  async function handleAdd() {
    setFormError(null);

    if (!label.trim()) {
      setFormError('Enter a name for this meal, e.g. Breakfast.');
      return;
    }
    if (!TIME_PATTERN.test(time)) {
      setFormError('Enter a time in 24-hour HH:MM format, e.g. 08:00.');
      return;
    }

    try {
      await createMealSlot.mutateAsync({ label: label.trim(), slot_time: `${time}:00` });
      setLabel('');
      setTime('');
    } catch {
      setFormError('Could not add this meal time. Please try again.');
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Meal Times</Text>

        <View className="gap-3">
          <TextField label="Name" value={label} onChangeText={setLabel} placeholder="Breakfast" />
          <TextField
            label="Time (24-hour)"
            value={time}
            onChangeText={setTime}
            placeholder="08:00"
            keyboardType="numbers-and-punctuation"
          />
          {formError ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
          ) : null}
          <Button label="Add meal time" onPress={handleAdd} loading={createMealSlot.isPending} />
        </View>

        {mealSlots.isLoading ? (
          <ActivityIndicator />
        ) : mealSlots.error ? (
          <ErrorState
            message="Couldn't load your meal times."
            onRetry={() => mealSlots.refetch()}
          />
        ) : mealSlots.data && mealSlots.data.length > 0 ? (
          <View className="gap-3">
            {mealSlots.data.map((slot) => (
              <Card key={slot.id}>
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-base font-semibold text-text dark:text-text-dark">
                      {slot.label}
                    </Text>
                    <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                      {slot.slot_time.slice(0, 5)}
                    </Text>
                  </View>
                  <Button
                    label="Remove"
                    variant="destructive"
                    onPress={() => deleteMealSlot.mutate(slot.id)}
                    loading={deleteMealSlot.isPending}
                  />
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <EmptyState
            title="No meal times yet"
            message="Add your first meal time above, e.g. Breakfast at 08:00."
          />
        )}
      </ScrollView>
    </Screen>
  );
}
