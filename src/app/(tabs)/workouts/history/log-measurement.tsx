import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useLogMeasurement } from '@/hooks/use-measurements';

export default function LogMeasurement() {
  const router = useRouter();
  const logMeasurement = useLogMeasurement();

  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipsCm, setHipsCm] = useState('');
  const [rightBicepCm, setRightBicepCm] = useState('');
  const [rightThighCm, setRightThighCm] = useState('');
  const [backCm, setBackCm] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSave() {
    const weight = Number(weightKg);
    if (!weight || weight <= 0) {
      setFormError('Enter a valid weight.');
      return;
    }
    setFormError(null);

    const bodyMeasurements: Record<string, number> = {};
    if (waistCm) bodyMeasurements.waist_cm = Number(waistCm);
    if (chestCm) bodyMeasurements.chest_cm = Number(chestCm);
    if (hipsCm) bodyMeasurements.hips_cm = Number(hipsCm);
    if (rightBicepCm) bodyMeasurements.right_bicep_cm = Number(rightBicepCm);
    if (rightThighCm) bodyMeasurements.right_thigh_cm = Number(rightThighCm);
    if (backCm) bodyMeasurements.back_cm = Number(backCm);

    try {
      await logMeasurement.mutateAsync({
        weightKg: weight,
        bodyMeasurements: Object.keys(bodyMeasurements).length > 0 ? bodyMeasurements : undefined,
        notes: notes.trim() || undefined,
      });
      router.back();
    } catch {
      setFormError('Something went wrong saving this measurement. Please try again.');
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-4 pb-8" showsVerticalScrollIndicator={false}>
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
        <TextField
          label="Right bicep (cm, optional)"
          value={rightBicepCm}
          onChangeText={setRightBicepCm}
          keyboardType="decimal-pad"
        />
        <TextField
          label="Right thigh (cm, optional)"
          value={rightThighCm}
          onChangeText={setRightThighCm}
          keyboardType="decimal-pad"
        />
        <TextField
          label="Back (cm, optional)"
          value={backCm}
          onChangeText={setBackCm}
          keyboardType="decimal-pad"
        />
        <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        <Button label="Save" onPress={handleSave} loading={logMeasurement.isPending} />
      </ScrollView>
    </Screen>
  );
}
