import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { HeroBanner } from '@/components/ui/hero-image';
import { Screen } from '@/components/ui/screen';
import { Widget } from '@/components/ui/widget';
import { MealRow } from '@/components/meal-row';
import { useImageSource } from '@/hooks/use-app-images';
import { useMealSlots } from '@/hooks/use-meal-slots';
import { useProfile } from '@/hooks/use-profile';
import { useTodayMealPlan } from '@/hooks/use-today-meal-plan';
import { widgetAccents } from '@/lib/theme-colors';

export default function MealsHub() {
  const router = useRouter();
  const heroSource = useImageSource('meals');
  const dailyTargetImage = useImageSource('mealsDailyTarget');
  const mealTimesImage = useImageSource('mealsMealTimes');
  const profile = useProfile();
  const mealSlots = useMealSlots();
  const todayPlan = useTodayMealPlan();

  const loading = profile.isLoading || mealSlots.isLoading;
  const error = profile.error ?? mealSlots.error;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4" showsVerticalScrollIndicator={false}>
        <HeroBanner source={heroSource} title="Meals" subtitle="Fuel your goals" />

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
                  backgroundImage={dailyTargetImage}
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
                  backgroundImage={mealTimesImage}
                  onPress={() => router.push('/(tabs)/meals/slots')}
                />
              </View>
            </View>

            {todayPlan.data && todayPlan.data.entries.length > 0 ? (
              <View className="gap-2">
                <Text className="text-lg font-semibold text-text dark:text-text-dark">Today</Text>
                {todayPlan.data.entries.map((entry) => (
                  <MealRow
                    key={entry.id}
                    entry={entry}
                    onPress={() =>
                      entry.recipe ? router.push(`/(tabs)/meals/${entry.recipe.id}`) : undefined
                    }
                  />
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
