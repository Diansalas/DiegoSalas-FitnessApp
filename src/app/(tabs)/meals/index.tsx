import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { Widget } from '@/components/ui/widget';
import { useMealSlots } from '@/hooks/use-meal-slots';
import { useProfile } from '@/hooks/use-profile';
import { useTodayMealPlan } from '@/hooks/use-today-meal-plan';
import { heroImages } from '@/lib/images';
import { widgetAccents } from '@/lib/theme-colors';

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
        <HeroBanner source={heroImages.meals} title="Meals" subtitle="Fuel your goals" />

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
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Widget
                  icon="flame"
                  accentColor={widgetAccents.orange}
                  label="Daily target"
                  value={profile.data?.calorie_target ? String(profile.data.calorie_target) : '--'}
                  unit={profile.data?.calorie_target ? 'kcal' : undefined}
                  onPress={() => router.push('/(tabs)/meals/targets')}
                />
              </View>
              <View className="flex-1">
                <Widget
                  icon="time"
                  accentColor={widgetAccents.cyan}
                  label="Meal times"
                  value={mealSlots.data?.length ? String(mealSlots.data.length) : '--'}
                  unit={mealSlots.data?.length ? 'a day' : undefined}
                  onPress={() => router.push('/(tabs)/meals/slots')}
                />
              </View>
            </View>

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
