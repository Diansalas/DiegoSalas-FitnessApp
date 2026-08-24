import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';

type ErrorStateProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <View className="items-center gap-3 py-8">
      <Text className="text-center text-base text-danger dark:text-danger-dark">{message}</Text>
      {onRetry ? (
        <View className="mt-2 self-stretch">
          <Button label="Try again" onPress={onRetry} variant="secondary" />
        </View>
      ) : null}
    </View>
  );
}
