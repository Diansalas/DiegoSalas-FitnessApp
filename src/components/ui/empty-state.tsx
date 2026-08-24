import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type EmptyStateProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="items-center gap-3 py-8">
      <Text className="text-center text-lg font-semibold text-text dark:text-text-dark">
        {title}
      </Text>
      {message ? (
        <Text className="text-center text-base text-text-muted dark:text-text-muted-dark">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View className="mt-2 self-stretch">
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
