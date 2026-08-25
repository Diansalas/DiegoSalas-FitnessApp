import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';

import { SettingHistory } from '@/components/admin/setting-history';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import {
  useAppSetting,
  useAppSettingHistory,
  useRevertAppSetting,
  useUpdateAppSetting,
} from '@/hooks/use-admin-settings';
import {
  MEAL_HEALTHY_DEFAULTS_FALLBACK,
  MEAL_INGREDIENT_MATCHING_FALLBACK,
  type MealHealthyDefaults,
  type MealIngredientMatching,
} from '@/lib/app-settings';

export default function MealDefaultsAdmin() {
  const healthy = useAppSetting<MealHealthyDefaults>(
    'meal_healthy_defaults',
    MEAL_HEALTHY_DEFAULTS_FALLBACK,
  );
  const healthyHistory = useAppSettingHistory('meal_healthy_defaults');
  const updateHealthy = useUpdateAppSetting<MealHealthyDefaults>('meal_healthy_defaults');
  const revertHealthy = useRevertAppSetting('meal_healthy_defaults');

  const matching = useAppSetting<MealIngredientMatching>(
    'meal_ingredient_matching',
    MEAL_INGREDIENT_MATCHING_FALLBACK,
  );
  const matchingHistory = useAppSettingHistory('meal_ingredient_matching');
  const updateMatching = useUpdateAppSetting<MealIngredientMatching>('meal_ingredient_matching');
  const revertMatching = useRevertAppSetting('meal_ingredient_matching');

  const [maxSugar, setMaxSugar] = useState('10');
  const [deepFryDisallowed, setDeepFryDisallowed] = useState(true);
  const [minVegFruit, setMinVegFruit] = useState('1');

  const [minMatchPct, setMinMatchPct] = useState('70');
  const [maxMissing, setMaxMissing] = useState('2');
  const [staples, setStaples] = useState<string[]>([]);
  const [stapleText, setStapleText] = useState('');

  const [revertingHealthyId, setRevertingHealthyId] = useState<string | null>(null);
  const [revertingMatchingId, setRevertingMatchingId] = useState<string | null>(null);
  const [healthyError, setHealthyError] = useState<string | null>(null);
  const [matchingError, setMatchingError] = useState<string | null>(null);

  useEffect(() => {
    if (!healthy.data) return;
    setMaxSugar(String(healthy.data.value.max_added_sugar_g_per_serving));
    setDeepFryDisallowed(healthy.data.value.deep_fry_disallowed);
    setMinVegFruit(String(healthy.data.value.min_veg_fruit_components));
  }, [healthy.data]);

  useEffect(() => {
    if (!matching.data) return;
    setMinMatchPct(String(matching.data.value.min_available_ingredient_pct));
    setMaxMissing(String(matching.data.value.max_missing_non_staple_ingredients));
    setStaples(matching.data.value.default_pantry_staples);
  }, [matching.data]);

  function addStaple() {
    if (!stapleText.trim()) return;
    setStaples((current) => [...current, stapleText.trim()]);
    setStapleText('');
  }

  async function handleSaveHealthy() {
    setHealthyError(null);
    try {
      await updateHealthy.mutateAsync({
        value: {
          max_added_sugar_g_per_serving: Number(maxSugar),
          deep_fry_disallowed: deepFryDisallowed,
          min_veg_fruit_components: Number(minVegFruit),
        },
        description: healthy.data?.description ?? 'Meal-generation "healthy" thresholds.',
        currentRowId: healthy.data?.id ?? null,
      });
    } catch {
      setHealthyError("Couldn't save. Please try again.");
    }
  }

  async function handleSaveMatching() {
    setMatchingError(null);
    try {
      await updateMatching.mutateAsync({
        value: {
          min_available_ingredient_pct: Number(minMatchPct),
          max_missing_non_staple_ingredients: Number(maxMissing),
          default_pantry_staples: staples,
        },
        description:
          matching.data?.description ?? 'Meal-generation ingredient-matching thresholds.',
        currentRowId: matching.data?.id ?? null,
      });
    } catch {
      setMatchingError("Couldn't save. Please try again.");
    }
  }

  if (healthy.isLoading || matching.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (healthy.error || matching.error) {
    return (
      <Screen>
        <ErrorState
          message="Couldn't load meal generation settings."
          onRetry={() => {
            healthy.refetch();
            matching.refetch();
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Meal Generation</Text>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            What counts as &quot;healthy&quot;
          </Text>

          <TextField
            label="Max added sugar per serving (g)"
            value={maxSugar}
            onChangeText={setMaxSugar}
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            A generated recipe with more added sugar per serving than this (unless fruit-based) is
            rejected.
          </Text>

          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-text dark:text-text-dark">
              Disallow deep-frying as the primary cooking method
            </Text>
            <Switch value={deepFryDisallowed} onValueChange={setDeepFryDisallowed} />
          </View>

          <TextField
            label="Min vegetable/fruit components"
            value={minVegFruit}
            onChangeText={setMinVegFruit}
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Every generated recipe must include at least this many vegetable or fruit components,
            where the meal type reasonably allows it.
          </Text>

          {healthyError ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{healthyError}</Text>
          ) : null}
          <Button label="Save" onPress={handleSaveHealthy} loading={updateHealthy.isPending} />
        </View>

        <SettingHistory
          entries={healthyHistory.data}
          revertingId={revertingHealthyId}
          onRevert={async (entryId) => {
            const entry = healthyHistory.data?.find((e) => e.id === entryId);
            if (!entry) return;
            setRevertingHealthyId(entryId);
            setHealthyError(null);
            try {
              await revertHealthy.mutateAsync({
                historicalValue: entry.value,
                historicalDescription: entry.description,
                currentRowId: healthy.data?.id ?? null,
              });
            } catch {
              setHealthyError("Couldn't revert. Please try again.");
            } finally {
              setRevertingHealthyId(null);
            }
          }}
        />

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Ingredient matching
          </Text>

          <TextField
            label="Min available-ingredient match (%)"
            value={minMatchPct}
            onChangeText={setMinMatchPct}
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            A recipe should use at least this percentage of ingredients the user already has (pantry
            staples don&apos;t count against this).
          </Text>

          <TextField
            label="Max missing non-staple ingredients"
            value={maxMissing}
            onChangeText={setMaxMissing}
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            How many extra ingredients a generated recipe is allowed to ask the user to buy before
            it&apos;s marked &quot;best available&quot; instead of a real match.
          </Text>

          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Default pantry staples (always assumed available)
          </Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label=""
                value={stapleText}
                onChangeText={setStapleText}
                placeholder="e.g. salt"
              />
            </View>
            <Button label="Add" variant="secondary" onPress={addStaple} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {staples.map((staple, index) => (
              <Chip
                key={`${staple}-${index}`}
                label={`${staple} ✕`}
                onPress={() => setStaples((current) => current.filter((_, i) => i !== index))}
              />
            ))}
          </View>

          {matchingError ? (
            <Text className="text-sm text-danger dark:text-danger-dark">{matchingError}</Text>
          ) : null}
          <Button label="Save" onPress={handleSaveMatching} loading={updateMatching.isPending} />
        </View>

        <SettingHistory
          entries={matchingHistory.data}
          revertingId={revertingMatchingId}
          onRevert={async (entryId) => {
            const entry = matchingHistory.data?.find((e) => e.id === entryId);
            if (!entry) return;
            setRevertingMatchingId(entryId);
            setMatchingError(null);
            try {
              await revertMatching.mutateAsync({
                historicalValue: entry.value,
                historicalDescription: entry.description,
                currentRowId: matching.data?.id ?? null,
              });
            } catch {
              setMatchingError("Couldn't revert. Please try again.");
            } finally {
              setRevertingMatchingId(null);
            }
          }}
        />
      </ScrollView>
    </Screen>
  );
}
