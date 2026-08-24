import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useAppSetting } from '@/hooks/use-admin-settings';
import { useAddMeasurement, useLatestMeasurement } from '@/hooks/use-measurements';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { DEFAULT_NUTRITION_FORMULA, type NutritionFormulaDefaults } from '@/lib/app-settings';
import {
  calculateNutritionTargets,
  type ActivityLevel,
  type Goal,
  type NutritionResult,
  type Sex,
} from '@/lib/nutrition';

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary' },
  { value: 'light', label: 'Light (1-3x/wk)' },
  { value: 'moderate', label: 'Moderate (3-5x/wk)' },
  { value: 'active', label: 'Active (6-7x/wk)' },
  { value: 'very_active', label: 'Very active' },
];

const GOAL_OPTIONS: { value: Goal; label: string }[] = [
  { value: 'fat_loss', label: 'Fat loss' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'muscle_gain', label: 'Muscle gain' },
];

const SEX_OPTIONS: { value: Sex; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: null, label: 'Prefer not to say' },
];

function TagEditor({
  tags,
  onChange,
  placeholder,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder: string;
}) {
  const [input, setInput] = useState('');

  function addTag() {
    const value = input.trim();
    if (value && !tags.includes(value)) {
      onChange([...tags, value]);
    }
    setInput('');
  }

  return (
    <View className="gap-2">
      <View className="flex-row gap-2">
        <View className="flex-1">
          <TextField
            label=""
            value={input}
            onChangeText={setInput}
            placeholder={placeholder}
            onSubmitEditing={addTag}
            returnKeyType="done"
          />
        </View>
        <Button label="Add" variant="secondary" onPress={addTag} />
      </View>
      {tags.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {tags.map((tag) => (
            <Chip
              key={tag}
              label={`${tag} ✕`}
              onPress={() => onChange(tags.filter((t) => t !== tag))}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function Targets() {
  const router = useRouter();
  const profile = useProfile();
  const latestMeasurement = useLatestMeasurement();
  const updateProfile = useUpdateProfile();
  const addMeasurement = useAddMeasurement();
  const nutritionFormula = useAppSetting<NutritionFormulaDefaults>(
    'nutrition_formula_defaults',
    DEFAULT_NUTRITION_FORMULA,
  );

  const [sex, setSex] = useState<Sex>(null);
  const [ageYears, setAgeYears] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<Goal>('maintenance');
  const [dietaryRestrictions, setDietaryRestrictions] = useState<string[]>([]);
  const [pantryStaples, setPantryStaples] = useState<string[]>([]);

  const [result, setResult] = useState<NutritionResult | null>(null);
  const [confirmedUnsafe, setConfirmedUnsafe] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [mode, setMode] = useState<'calculate' | 'manual'>('calculate');
  const [manualCalories, setManualCalories] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarb, setManualCarb] = useState('');
  const [manualFat, setManualFat] = useState('');

  useEffect(() => {
    if (!profile.data) return;
    setSex((profile.data.sex as Sex) ?? null);
    setAgeYears(profile.data.age_years ? String(profile.data.age_years) : '');
    setHeightCm(profile.data.height_cm ? String(profile.data.height_cm) : '');
    setActivityLevel((profile.data.activity_level as ActivityLevel) ?? 'moderate');
    setGoal((profile.data.goal as Goal) ?? 'maintenance');
    setDietaryRestrictions(profile.data.dietary_restrictions ?? []);
    const staples = profile.data.pantry_staples;
    setPantryStaples(Array.isArray(staples) ? (staples as string[]) : []);

    if (profile.data.calorie_target_is_custom) {
      setMode('manual');
      setManualCalories(profile.data.calorie_target ? String(profile.data.calorie_target) : '');
      setManualProtein(profile.data.protein_g_target ? String(profile.data.protein_g_target) : '');
      setManualCarb(profile.data.carb_g_target ? String(profile.data.carb_g_target) : '');
      setManualFat(profile.data.fat_g_target ? String(profile.data.fat_g_target) : '');
    }
  }, [profile.data]);

  useEffect(() => {
    if (latestMeasurement.data?.weight_kg) {
      setWeightKg(String(latestMeasurement.data.weight_kg));
    }
  }, [latestMeasurement.data]);

  function handleCalculate() {
    setFormError(null);
    setResult(null);
    setConfirmedUnsafe(false);

    const weight = Number(weightKg);
    const height = Number(heightCm);
    const age = Number(ageYears);

    if (!weight || weight <= 0) {
      setFormError('Enter a valid weight.');
      return;
    }
    if (!height || height <= 0) {
      setFormError('Enter a valid height.');
      return;
    }
    if (!age || age <= 0) {
      setFormError('Enter a valid age.');
      return;
    }

    setResult(
      calculateNutritionTargets(
        {
          weightKg: weight,
          heightCm: height,
          ageYears: age,
          sex,
          activityLevel,
          goal,
        },
        nutritionFormula.data?.value,
      ),
    );
  }

  async function handleSave() {
    if (!result) return;
    if (result.belowSafetyFloor && !confirmedUnsafe) {
      setFormError('Please confirm you understand this target is below the safe minimum.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await addMeasurement.mutateAsync(Number(weightKg));
      await updateProfile.mutateAsync({
        sex,
        age_years: Number(ageYears),
        height_cm: Number(heightCm),
        activity_level: activityLevel,
        activity_multiplier: result.activityMultiplier,
        goal,
        dietary_restrictions: dietaryRestrictions,
        pantry_staples: pantryStaples,
        calorie_target_is_custom: false,
        bmr: result.bmr,
        tdee: result.tdee,
        calorie_target: result.calorieTarget,
        protein_g_target: result.proteinG,
        carb_g_target: result.carbG,
        fat_g_target: result.fatG,
        nutrition_calculated_at: result.calculatedAt,
      });
      router.back();
    } catch {
      setFormError('Something went wrong saving your target. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveManual() {
    setFormError(null);

    const calories = Number(manualCalories);
    const protein = Number(manualProtein);
    const carb = Number(manualCarb);
    const fat = Number(manualFat);

    if (!calories || calories <= 0) {
      setFormError('Enter a valid daily calorie target.');
      return;
    }
    if (!protein || protein < 0 || !carb || carb < 0 || !fat || fat < 0) {
      setFormError('Enter valid protein, carb, and fat targets (in grams).');
      return;
    }

    setSaving(true);
    try {
      if (weightKg) {
        await addMeasurement.mutateAsync(Number(weightKg));
      }
      await updateProfile.mutateAsync({
        sex,
        age_years: ageYears ? Number(ageYears) : null,
        height_cm: heightCm ? Number(heightCm) : null,
        activity_level: activityLevel,
        goal,
        dietary_restrictions: dietaryRestrictions,
        pantry_staples: pantryStaples,
        calorie_target_is_custom: true,
        calorie_target: calories,
        protein_g_target: protein,
        carb_g_target: carb,
        fat_g_target: fat,
      });
      router.back();
    } catch {
      setFormError('Something went wrong saving your target. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (profile.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (profile.error) {
    return (
      <Screen>
        <ErrorState message="Couldn't load your profile." onRetry={() => profile.refetch()} />
      </Screen>
    );
  }

  const hasCustomTarget = !!profile.data?.calorie_target_is_custom;

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Sex</Text>
          <View className="flex-row flex-wrap gap-2">
            {SEX_OPTIONS.map((option) => (
              <Chip
                key={option.label}
                label={option.label}
                variant={sex === option.value ? 'selected' : 'default'}
                onPress={() => setSex(option.value)}
              />
            ))}
          </View>
        </View>

        <TextField
          label="Age (years)"
          value={ageYears}
          onChangeText={setAgeYears}
          keyboardType="number-pad"
        />
        <TextField
          label="Height (cm)"
          value={heightCm}
          onChangeText={setHeightCm}
          keyboardType="decimal-pad"
        />
        <TextField
          label="Current weight (kg)"
          value={weightKg}
          onChangeText={setWeightKg}
          keyboardType="decimal-pad"
        />

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Activity level</Text>
          <View className="flex-row flex-wrap gap-2">
            {ACTIVITY_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                variant={activityLevel === option.value ? 'selected' : 'default'}
                onPress={() => setActivityLevel(option.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Goal</Text>
          <View className="flex-row flex-wrap gap-2">
            {GOAL_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                variant={goal === option.value ? 'selected' : 'default'}
                onPress={() => setGoal(option.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Dietary restrictions / allergies
          </Text>
          <TagEditor
            tags={dietaryRestrictions}
            onChange={setDietaryRestrictions}
            placeholder="e.g. shellfish, keto"
          />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Pantry staples (always assumed available)
          </Text>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Leave empty to use the default staples list.
          </Text>
          <TagEditor
            tags={pantryStaples}
            onChange={setPantryStaples}
            placeholder="e.g. soy sauce"
          />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Daily target</Text>
          <View className="flex-row gap-2">
            <Chip
              label="Calculate for me"
              variant={mode === 'calculate' ? 'selected' : 'default'}
              onPress={() => setMode('calculate')}
            />
            <Chip
              label="I have my own target"
              variant={mode === 'manual' ? 'selected' : 'default'}
              onPress={() => setMode('manual')}
            />
          </View>
        </View>

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        {mode === 'manual' ? (
          <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              Enter the target given to you (e.g. by a doctor or nutritionist). This won&apos;t be
              overwritten by the calculator.
            </Text>
            <TextField
              label="Daily calories (kcal)"
              value={manualCalories}
              onChangeText={setManualCalories}
              keyboardType="number-pad"
            />
            <View className="flex-row gap-3">
              <View className="flex-1">
                <TextField
                  label="Protein (g)"
                  value={manualProtein}
                  onChangeText={setManualProtein}
                  keyboardType="number-pad"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label="Carbs (g)"
                  value={manualCarb}
                  onChangeText={setManualCarb}
                  keyboardType="number-pad"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label="Fat (g)"
                  value={manualFat}
                  onChangeText={setManualFat}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <Button label="Save target" onPress={handleSaveManual} loading={saving} />
          </View>
        ) : (
          <>
            <Button label="Calculate target" onPress={handleCalculate} variant="secondary" />

            {result ? (
              <View className="gap-3 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
                <Text className="text-lg font-bold text-text dark:text-text-dark">
                  {result.calorieTarget} kcal/day
                </Text>
                <Text className="text-base text-text-muted dark:text-text-muted-dark">
                  {result.proteinG}g protein · {result.carbG}g carbs · {result.fatG}g fat
                </Text>
                <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                  BMR {result.bmr} · TDEE {result.tdee}
                </Text>

                {result.belowSafetyFloor ? (
                  <View className="gap-2 rounded-xl bg-warning/15 p-3 dark:bg-warning-dark/20">
                    <Text className="text-sm text-warning dark:text-warning-dark">
                      This target is below the general safe minimum. Please confirm you understand
                      the tradeoffs before saving.
                    </Text>
                    <View className="flex-row items-center gap-2">
                      <Switch value={confirmedUnsafe} onValueChange={setConfirmedUnsafe} />
                      <Text className="text-sm text-text dark:text-text-dark">I understand</Text>
                    </View>
                  </View>
                ) : null}

                {hasCustomTarget ? (
                  <Text className="text-sm text-text-muted dark:text-text-muted-dark">
                    You currently have a custom target of {profile.data?.calorie_target} kcal.
                    Saving will replace it with this calculated value.
                  </Text>
                ) : null}

                <Button label="Save target" onPress={handleSave} loading={saving} />
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
