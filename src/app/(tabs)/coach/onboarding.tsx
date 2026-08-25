import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ErrorState } from '@/components/ui/error-state';
import { NumberStepper } from '@/components/ui/number-stepper';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useAICoachProfile, useUpsertAICoachProfile } from '@/hooks/use-ai-coach';
import { useLogMeasurement } from '@/hooks/use-measurements';
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  formatEquipmentLabel,
  PRIMARY_GOALS,
  TRAINING_DAYS_OPTIONS,
  type ExperienceLevel,
  type PrimaryGoal,
} from '@/lib/ai-coach';

export default function CoachOnboarding() {
  const router = useRouter();
  const profile = useAICoachProfile();
  const upsertProfile = useUpsertAICoachProfile();
  const logMeasurement = useLogMeasurement();

  const [initialized, setInitialized] = useState(false);
  const [daysPerWeek, setDaysPerWeek] = useState<number | null>(null);
  const [sessionLengthMinutes, setSessionLengthMinutes] = useState(45);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | null>(null);
  const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal | null>(null);
  const [equipment, setEquipment] = useState<Set<string>>(new Set(['bodyweight', 'none']));
  const [injuries, setInjuries] = useState<string[]>([]);
  const [injuryText, setInjuryText] = useState('');

  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialized || !profile.data) return;
    setDaysPerWeek(profile.data.training_days_per_week);
    setSessionLengthMinutes(profile.data.session_length_minutes);
    setExperienceLevel(profile.data.experience_level as ExperienceLevel);
    setPrimaryGoal(profile.data.primary_goal as PrimaryGoal);
    setEquipment(new Set(profile.data.equipment_available));
    setInjuries((profile.data.injuries_limitations as string[]) ?? []);
    setInitialized(true);
  }, [initialized, profile.data]);

  function toggleEquipment(value: string) {
    setEquipment((current) => {
      const next = new Set(current);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  function addInjury() {
    if (!injuryText.trim()) return;
    setInjuries((current) => [...current, injuryText.trim()]);
    setInjuryText('');
  }

  function removeInjury(index: number) {
    setInjuries((current) => current.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (!daysPerWeek || !experienceLevel || !primaryGoal) {
      setFormError('Choose training days, experience level, and a goal.');
      return;
    }
    if (equipment.size === 0) {
      setFormError('Select at least one piece of available equipment.');
      return;
    }
    setFormError(null);

    try {
      await upsertProfile.mutateAsync({
        training_days_per_week: daysPerWeek,
        session_length_minutes: sessionLengthMinutes,
        experience_level: experienceLevel,
        primary_goal: primaryGoal,
        injuries_limitations: injuries,
        equipment_available: Array.from(equipment),
      });

      const weight = Number(weightKg);
      if (weight > 0) {
        const bodyMeasurements: Record<string, number> = {};
        if (waistCm) bodyMeasurements.waist_cm = Number(waistCm);
        if (chestCm) bodyMeasurements.chest_cm = Number(chestCm);
        if (hipsCm) bodyMeasurements.hips_cm = Number(hipsCm);
        await logMeasurement.mutateAsync({
          weightKg: weight,
          bodyMeasurements: Object.keys(bodyMeasurements).length > 0 ? bodyMeasurements : undefined,
        });
      }

      router.replace('/(tabs)/coach/generate');
    } catch {
      setFormError('Something went wrong saving your coach profile. Please try again.');
    }
  }

  const saving = upsertProfile.isPending || logMeasurement.isPending;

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
        <ErrorState message="Couldn't load your coach profile." onRetry={() => profile.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Set up your coach</Text>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Training days per week
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {TRAINING_DAYS_OPTIONS.map((days) => (
              <Chip
                key={days}
                label={String(days)}
                variant={daysPerWeek === days ? 'selected' : 'default'}
                onPress={() => setDaysPerWeek(days)}
              />
            ))}
          </View>
        </View>

        <View className="items-center">
          <NumberStepper
            label="Session length (minutes)"
            value={sessionLengthMinutes}
            onChange={setSessionLengthMinutes}
            step={5}
            min={15}
            max={180}
          />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Experience level
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {EXPERIENCE_LEVELS.map((level) => (
              <Chip
                key={level.value}
                label={level.label}
                variant={experienceLevel === level.value ? 'selected' : 'default'}
                onPress={() => setExperienceLevel(level.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Primary goal</Text>
          <View className="flex-row flex-wrap gap-2">
            {PRIMARY_GOALS.map((goal) => (
              <Chip
                key={goal.value}
                label={goal.label}
                variant={primaryGoal === goal.value ? 'selected' : 'default'}
                onPress={() => setPrimaryGoal(goal.value)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Equipment available
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label="Full gym access"
              onPress={() => setEquipment(new Set(EQUIPMENT_OPTIONS))}
            />
            {EQUIPMENT_OPTIONS.map((option) => (
              <Chip
                key={option}
                label={formatEquipmentLabel(option)}
                variant={equipment.has(option) ? 'selected' : 'default'}
                onPress={() => toggleEquipment(option)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Injuries or limitations (optional)
          </Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label=""
                value={injuryText}
                onChangeText={setInjuryText}
                placeholder="e.g. lower back"
              />
            </View>
            <Button label="Add" variant="secondary" onPress={addInjury} />
          </View>
          {injuries.length > 0 ? (
            <View className="flex-row flex-wrap gap-2">
              {injuries.map((injury, index) => (
                <Chip
                  key={`${injury}-${index}`}
                  label={`${injury} ✕`}
                  onPress={() => removeInjury(index)}
                />
              ))}
            </View>
          ) : null}
        </View>

        <View className="gap-3">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Current measurements (optional)
          </Text>
          <TextField
            label="Weight (kg)"
            value={weightKg}
            onChangeText={setWeightKg}
            keyboardType="decimal-pad"
          />
          <TextField
            label="Waist (cm, optional)"
            value={waistCm}
            onChangeText={setWaistCm}
            keyboardType="decimal-pad"
          />
          <TextField
            label="Chest (cm, optional)"
            value={chestCm}
            onChangeText={setChestCm}
            keyboardType="decimal-pad"
          />
          <TextField
            label="Hips (cm, optional)"
            value={hipsCm}
            onChangeText={setHipsCm}
            keyboardType="decimal-pad"
          />
        </View>

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        <Button label="Continue" onPress={handleSubmit} loading={saving} />
      </ScrollView>
    </Screen>
  );
}
