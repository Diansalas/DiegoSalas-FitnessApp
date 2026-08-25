import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { SettingHistory } from '@/components/admin/setting-history';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import {
  useAppSetting,
  useAppSettingHistory,
  useRevertAppSetting,
  useUpdateAppSetting,
} from '@/hooks/use-admin-settings';
import { useLatestMeasurement } from '@/hooks/use-measurements';
import { useProfile } from '@/hooks/use-profile';
import { DEFAULT_NUTRITION_FORMULA, type NutritionFormulaDefaults } from '@/lib/app-settings';
import {
  calculateNutritionTargets,
  type ActivityLevel,
  type Goal,
  type Sex,
} from '@/lib/nutrition';

const GOALS: Goal[] = ['fat_loss', 'maintenance', 'muscle_gain'];
const ACTIVITY_LEVELS: ActivityLevel[] = [
  'sedentary',
  'light',
  'moderate',
  'active',
  'very_active',
];

export default function NutritionFormulaAdmin() {
  const setting = useAppSetting<NutritionFormulaDefaults>(
    'nutrition_formula_defaults',
    DEFAULT_NUTRITION_FORMULA,
  );
  const history = useAppSettingHistory('nutrition_formula_defaults');
  const update = useUpdateAppSetting<NutritionFormulaDefaults>('nutrition_formula_defaults');
  const revert = useRevertAppSetting('nutrition_formula_defaults');
  const profile = useProfile();
  const latestMeasurement = useLatestMeasurement();

  const [form, setForm] = useState<NutritionFormulaDefaults>(DEFAULT_NUTRITION_FORMULA);
  const [confirming, setConfirming] = useState(false);
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (setting.data) setForm(setting.data.value);
  }, [setting.data]);

  function updateField<K extends keyof NutritionFormulaDefaults>(
    group: K,
    key: string,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [group]: { ...current[group], [key]: Number(value) },
    }));
  }

  async function handleConfirmSave() {
    setSaveError(null);
    try {
      await update.mutateAsync({
        value: form,
        description: setting.data?.description ?? 'Nutrition formula constants.',
        currentRowId: setting.data?.id ?? null,
      });
      setConfirming(false);
    } catch {
      setSaveError("Couldn't save. Please try again.");
    }
  }

  const canPreview =
    profile.data?.height_cm != null &&
    profile.data?.age_years != null &&
    profile.data?.activity_level &&
    profile.data?.goal &&
    latestMeasurement.data?.weight_kg != null;

  const preview = canPreview
    ? calculateNutritionTargets(
        {
          weightKg: latestMeasurement.data!.weight_kg!,
          heightCm: profile.data!.height_cm!,
          ageYears: profile.data!.age_years!,
          sex: profile.data!.sex as Sex,
          activityLevel: profile.data!.activity_level as ActivityLevel,
          goal: profile.data!.goal as Goal,
        },
        form,
      )
    : null;

  if (setting.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (setting.error) {
    return (
      <Screen>
        <ErrorState
          message="Couldn't load nutrition formula settings."
          onRetry={() => setting.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Nutrition Formula</Text>

        <Card>
          <Text className="text-sm font-semibold text-text dark:text-text-dark">
            Live preview (your own profile)
          </Text>
          {preview ? (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              With these values, your target would become: {preview.calorieTarget} kcal ·{' '}
              {preview.proteinG}p / {preview.carbG}c / {preview.fatG}f
            </Text>
          ) : (
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              Set up your own nutrition profile in Meals to see a live preview here.
            </Text>
          )}
        </Card>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Activity multipliers
          </Text>
          {ACTIVITY_LEVELS.map((level) => (
            <TextField
              key={level}
              label={level}
              value={String(form.activity_multipliers[level])}
              onChangeText={(text) => updateField('activity_multipliers', level, text)}
              keyboardType="decimal-pad"
            />
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Calorie target factor (× TDEE)
          </Text>
          {GOALS.map((goal) => (
            <TextField
              key={goal}
              label={goal.replace('_', ' ')}
              value={String(form.calorie_target_factor[goal])}
              onChangeText={(text) => updateField('calorie_target_factor', goal, text)}
              keyboardType="decimal-pad"
            />
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Protein (g per kg bodyweight)
          </Text>
          {GOALS.map((goal) => (
            <TextField
              key={goal}
              label={goal.replace('_', ' ')}
              value={String(form.protein_g_per_kg[goal])}
              onChangeText={(text) => updateField('protein_g_per_kg', goal, text)}
              keyboardType="decimal-pad"
            />
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Fat (% of calories)
          </Text>
          {GOALS.map((goal) => (
            <TextField
              key={goal}
              label={goal.replace('_', ' ')}
              value={String(form.fat_percent[goal])}
              onChangeText={(text) => updateField('fat_percent', goal, text)}
              keyboardType="decimal-pad"
            />
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Safety floor (kcal)
          </Text>
          <TextField
            label="male"
            value={String(form.safety_floor_kcal.male)}
            onChangeText={(text) => updateField('safety_floor_kcal', 'male', text)}
            keyboardType="number-pad"
          />
          <TextField
            label="female"
            value={String(form.safety_floor_kcal.female)}
            onChangeText={(text) => updateField('safety_floor_kcal', 'female', text)}
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            A calculated target below this triggers a &quot;this is below the safe minimum&quot;
            confirm step for the user.
          </Text>
        </View>

        {saveError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{saveError}</Text>
        ) : null}

        {confirming ? (
          <Card>
            <Text className="text-sm font-semibold text-text dark:text-text-dark">
              Confirm this change
            </Text>
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              This changes calorie and macro targets for every future calculation, for every user.
            </Text>
            <View className="mt-2 flex-row gap-2">
              <View className="flex-1">
                <Button label="Cancel" variant="secondary" onPress={() => setConfirming(false)} />
              </View>
              <View className="flex-1">
                <Button
                  label="Confirm & Save"
                  onPress={handleConfirmSave}
                  loading={update.isPending}
                />
              </View>
            </View>
          </Card>
        ) : (
          <Button label="Save" onPress={() => setConfirming(true)} />
        )}

        <SettingHistory
          entries={history.data}
          revertingId={revertingId}
          onRevert={async (entryId) => {
            const entry = history.data?.find((e) => e.id === entryId);
            if (!entry) return;
            setRevertingId(entryId);
            setSaveError(null);
            try {
              await revert.mutateAsync({
                historicalValue: entry.value,
                historicalDescription: entry.description,
                currentRowId: setting.data?.id ?? null,
              });
            } catch {
              setSaveError("Couldn't revert. Please try again.");
            } finally {
              setRevertingId(null);
            }
          }}
        />
      </ScrollView>
    </Screen>
  );
}
