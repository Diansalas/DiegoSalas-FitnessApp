import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';

type HistoryEntry = {
  id: string;
  is_active: boolean;
  created_at: string;
};

type SettingHistoryProps = {
  entries: HistoryEntry[] | undefined;
  revertingId: string | null;
  onRevert: (entryId: string) => void;
};

// Shared "what was this before, and can I undo it" list per
// admin-backoffice-ux's versioning rule -- every app_settings editor shows
// this below its form.
export function SettingHistory({ entries, revertingId, onRevert }: SettingHistoryProps) {
  if (!entries || entries.length === 0) return null;

  return (
    <View className="gap-2">
      <Text className="text-lg font-semibold text-text dark:text-text-dark">History</Text>
      {entries.map((entry) => (
        <Card key={entry.id}>
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-sm text-text-muted dark:text-text-muted-dark">
              {new Date(entry.created_at).toLocaleString()}
            </Text>
            {entry.is_active ? (
              <Chip label="Current" variant="success" />
            ) : (
              <Button
                label="Revert to this"
                variant="secondary"
                onPress={() => onRevert(entry.id)}
                loading={revertingId === entry.id}
              />
            )}
          </View>
        </Card>
      ))}
    </View>
  );
}
