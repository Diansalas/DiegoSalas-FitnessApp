import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import {
  useActiveWorkoutPlan,
  useCreateWorkoutPlan,
  useDeactivateActivePlan,
} from '@/hooks/use-workout-plan';
import { suggestSplitType, type SplitType } from '@/lib/workout-plan';

const SPLIT_OPTIONS: { value: SplitType; label: string }[] = [
  { value: 'full_body', label: 'Full body' },
  { value: 'upper_lower', label: 'Upper/Lower' },
  { value: 'push_pull_legs', label: 'Push/Pull/Legs' },
  { value: 'custom', label: 'Custom' },
];

// targetUserId is only present when a coach reaches this screen from a
// client's detail page -- absent for the normal self-use path.
export default function NewPlan() {
  const router = useRouter();
  const { targetUserId } = useLocalSearchParams<{ targetUserId?: string }>();
  const activePlan = useActiveWorkoutPlan(targetUserId);
  const deactivatePlan = useDeactivateActivePlan(targetUserId);
  const createPlan = useCreateWorkoutPlan(targetUserId);

  const [name, setName] = useState('');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [splitType, setSplitType] = useState<SplitType>(suggestSplitType(4));
  const [splitTypeTouched, setSplitTypeTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function handleSelectDays(days: number) {
    setDaysPerWeek(days);
    if (!splitTypeTouched) {
      setSplitType(suggestSplitType(days));
    }
  }

  async function handleCreate() {
    if (!name.trim()) {
      setFormError('Enter a name for your plan.');
      return;
    }
    setFormError(null);
    try {
      await createPlan.mutateAsync({ name: name.trim(), splitType, daysPerWeek });
      router.replace({
        pathname: '/(tabs)/workouts/plan',
        params: targetUserId ? { targetUserId } : {},
      });
    } catch {
      setFormError('Something went wrong creating your plan. Please try again.');
    }
  }

  if (activePlan.isLoading) {
    return (
      <Screen>
        <ActivityIndicator />
      </Screen>
    );
  }

  if (activePlan.data) {
    return (
      <Screen>
        <View className="gap-4 rounded-2xl border border-border bg-surface p-4 dark:border-border-dark dark:bg-surface-dark">
          <Text className="text-base text-text dark:text-text-dark">
            You already have an active plan &quot;{activePlan.data.name}&quot;. Creating a new plan
            will deactivate it — your history and logged sets stay intact.
          </Text>
          <Button
            label="Deactivate & continue"
            onPress={() => deactivatePlan.mutate(activePlan.data!.id)}
            loading={deactivatePlan.isPending}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <TextField label="Plan name" value={name} onChangeText={setName} placeholder="My Plan" />

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">Days per week</Text>
          <View className="flex-row flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((days) => (
              <Chip
                key={days}
                label={String(days)}
                variant={daysPerWeek === days ? 'selected' : 'default'}
                onPress={() => handleSelectDays(days)}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-text dark:text-text-dark">
            Split{!splitTypeTouched ? ' (suggested for your days/week)' : ''}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {SPLIT_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                variant={splitType === option.value ? 'selected' : 'default'}
                onPress={() => {
                  setSplitType(option.value);
                  setSplitTypeTouched(true);
                }}
              />
            ))}
          </View>
        </View>

        {formError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{formError}</Text>
        ) : null}

        <Button label="Create plan" onPress={handleCreate} loading={createPlan.isPending} />
      </ScrollView>
    </Screen>
  );
}
