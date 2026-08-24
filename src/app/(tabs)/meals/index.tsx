import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useMealSlots } from '@/hooks/use-meal-slots';
import { useProfile } from '@/hooks/use-profile';
import { useTodayMealPlan } from '@/hooks/use-today-meal-plan';

export default function MealsHub() {
  const router = useRouter();
  const profile = useProfile();
  const mealSlots = useMealSlots();
  const todayPlan = useTodayMealPlan();

  const loading = profile.isLoading || mealSlots.isLoading;
  const error = profile.error ?? mealSlots.error;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Meals</Text>

        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <ErrorState
            message="Couldn't load your meal setup."
            onRetry={() => {
              profile.refetch();
              mealSlots.refetch();
            }}
          />
        ) : (
          <>
            <Card onPress={() => router.push('/(tabs)/meals/targets')}>
              <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
                Daily target
              </Text>
              {profile.data?.calorie_target ? (
                <Text className="mt-1 text-xl font-bold text-text dark:text-text-dark">
                  {profile.data.calorie_target} kcal · {profile.data.protein_g_target ?? 0}p /{' '}
                  {profile.data.carb_g_target ?? 0}c / {profile.data.fat_g_target ?? 0}f
                </Text>
              ) : (
                <Text className="mt-1 text-base text-text-muted dark:text-text-muted-dark">
                  Not set yet — tap to calculate your target
                </Text>
              )}
            </Card>

            <Card onPress={() => router.push('/(tabs)/meals/slots')}>
              <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
                Meal times
              </Text>
              <Text className="mt-1 text-base text-text dark:text-text-dark">
                {mealSlots.data && mealSlots.data.length > 0
                  ? `${mealSlots.data.length} meal${mealSlots.data.length === 1 ? '' : 's'} a day`
                  : 'Not set yet — tap to add your meal times'}
              </Text>
            </Card>

            {todayPlan.data && todayPlan.data.entries.length > 0 ? (
              <View className="gap-2">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">Today</Text>
                {todayPlan.data.entries.map((entry) => (
                  <Card
                    key={entry.id}
                    onPress={() =>
                      entry.recipe ? router.push(`/(tabs)/meals/${entry.recipe.id}`) : undefined
                    }
                  >
                    <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
                      {entry.meal_slot.label}
                    </Text>
                    <Text className="mt-1 text-base font-semibold text-text dark:text-text-dark">
                      {entry.recipe?.title ?? 'Not assigned yet'}
                    </Text>
                  </Card>
                ))}
              </View>
            ) : null}

            <View className="gap-3 pt-2">
              <Button
                label="Generate today's meals"
                onPress={() => router.push('/(tabs)/meals/generate')}
                disabled={!profile.data?.calorie_target || !mealSlots.data?.length}
              />
              <Button
                label="Recipe library"
                variant="secondary"
                onPress={() => router.push('/(tabs)/meals/library')}
              />
            </View>

            {!profile.data?.calorie_target || !mealSlots.data?.length ? (
              <EmptyState
                title="Set up your meal plan"
                message="Add a daily calorie target and your meal times before generating meals."
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
