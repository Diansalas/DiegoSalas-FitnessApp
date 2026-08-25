import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { SettingHistory } from '@/components/admin/setting-history';
import { Button } from '@/components/ui/button';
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
  AI_COACH_PROGRAMMING_DEFAULTS_FALLBACK,
  type AICoachProgrammingDefaults,
  type ExperienceLevel,
} from '@/lib/app-settings';

const EXPERIENCE_LEVELS: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];

export default function AICoachDefaultsAdmin() {
  const setting = useAppSetting<AICoachProgrammingDefaults>(
    'ai_coach_programming_defaults',
    AI_COACH_PROGRAMMING_DEFAULTS_FALLBACK,
  );
  const history = useAppSettingHistory('ai_coach_programming_defaults');
  const update = useUpdateAppSetting<AICoachProgrammingDefaults>('ai_coach_programming_defaults');
  const revert = useRevertAppSetting('ai_coach_programming_defaults');

  const [form, setForm] = useState<AICoachProgrammingDefaults>(
    AI_COACH_PROGRAMMING_DEFAULTS_FALLBACK,
  );
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (setting.data) setForm(setting.data.value);
  }, [setting.data]);

  function updateVolume(level: ExperienceLevel, bound: 'min' | 'max', text: string) {
    setForm((current) => ({
      ...current,
      volume_landmarks_sets_per_week: {
        ...current.volume_landmarks_sets_per_week,
        [level]: { ...current.volume_landmarks_sets_per_week[level], [bound]: Number(text) },
      },
    }));
  }

  function updateDeload(bound: 'min' | 'max', text: string) {
    setForm((current) => ({
      ...current,
      deload_cadence_weeks: { ...current.deload_cadence_weeks, [bound]: Number(text) },
    }));
  }

  async function handleSave() {
    setSaveError(null);
    try {
      await update.mutateAsync({
        value: form,
        description: setting.data?.description ?? 'AI coach programming parameters.',
        currentRowId: setting.data?.id ?? null,
      });
    } catch {
      setSaveError("Couldn't save. Please try again.");
    }
  }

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
        <ErrorState message="Couldn't load AI coach settings." onRetry={() => setting.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerClassName="gap-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-2xl font-bold text-text dark:text-text-dark">AI Coach</Text>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Weekly volume landmarks (sets per muscle group)
          </Text>
          {EXPERIENCE_LEVELS.map((level) => (
            <View key={level} className="flex-row gap-2">
              <View className="flex-1">
                <TextField
                  label={`${level} min`}
                  value={String(form.volume_landmarks_sets_per_week[level].min)}
                  onChangeText={(text) => updateVolume(level, 'min', text)}
                  keyboardType="number-pad"
                />
              </View>
              <View className="flex-1">
                <TextField
                  label={`${level} max`}
                  value={String(form.volume_landmarks_sets_per_week[level].max)}
                  onChangeText={(text) => updateVolume(level, 'max', text)}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          ))}
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Deload cadence (weeks)
          </Text>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TextField
                label="min"
                value={String(form.deload_cadence_weeks.min)}
                onChangeText={(text) => updateDeload('min', text)}
                keyboardType="number-pad"
              />
            </View>
            <View className="flex-1">
              <TextField
                label="max"
                value={String(form.deload_cadence_weeks.max)}
                onChangeText={(text) => updateDeload('max', text)}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            How often the coach schedules a deload week of progressive loading.
          </Text>
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Session-length heuristic
          </Text>
          <TextField
            label="Warm-up/cool-down buffer (minutes)"
            value={String(form.session_length_buffer_minutes)}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, session_length_buffer_minutes: Number(text) }))
            }
            keyboardType="number-pad"
          />
          <TextField
            label="Minutes per exercise"
            value={String(form.minutes_per_exercise)}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, minutes_per_exercise: Number(text) }))
            }
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Used to estimate how many exercises fit in a session: (session length − buffer) ÷
            minutes per exercise.
          </Text>
        </View>

        <View className="gap-3">
          <Text className="text-lg font-semibold text-text dark:text-text-dark">
            Exercise-pool guard
          </Text>
          <TextField
            label="Minimum exercises available"
            value={String(form.min_exercise_pool_size)}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, min_exercise_pool_size: Number(text) }))
            }
            keyboardType="number-pad"
          />
          <TextField
            label="Minimum muscle groups covered"
            value={String(form.min_muscle_groups_covered)}
            onChangeText={(text) =>
              setForm((current) => ({ ...current, min_muscle_groups_covered: Number(text) }))
            }
            keyboardType="number-pad"
          />
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            If a user&apos;s selected equipment leaves fewer exercises or muscle groups than this,
            they get a clear error instead of a broken routine.
          </Text>
        </View>

        {saveError ? (
          <Text className="text-sm text-danger dark:text-danger-dark">{saveError}</Text>
        ) : null}
        <Button label="Save" onPress={handleSave} loading={update.isPending} />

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
