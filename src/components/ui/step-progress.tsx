import { Text, View } from 'react-native';

type StepProgressProps = {
  current: number;
  total: number;
  label?: string;
};

export function StepProgress({ current, total, label }: StepProgressProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-text-muted dark:text-text-muted-dark">
        {label ?? `Step ${current} of ${total}`}
      </Text>
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            className={
              'h-1.5 flex-1 rounded-full ' +
              (index < current
                ? 'bg-primary dark:bg-primary-dark'
                : 'bg-border dark:bg-border-dark')
            }
          />
        ))}
      </View>
    </View>
  );
}
