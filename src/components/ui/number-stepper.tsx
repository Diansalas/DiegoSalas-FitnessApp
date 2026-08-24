import { Pressable, Text, View } from 'react-native';

type NumberStepperProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  min?: number;
  max?: number;
  decimals?: number;
};

export function NumberStepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max,
  decimals = 0,
}: NumberStepperProps) {
  function clamp(next: number): number {
    let result = next;
    if (min !== undefined) result = Math.max(min, result);
    if (max !== undefined) result = Math.min(max, result);
    return Math.round(result * 10 ** decimals) / 10 ** decimals;
  }

  return (
    <View className="items-center gap-1.5">
      <Text className="text-sm font-medium text-text dark:text-text-dark">{label}</Text>
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => onChange(clamp(value - step))}
          className="h-10 w-10 items-center justify-center rounded-full border border-border dark:border-border-dark"
        >
          <Text className="text-xl font-semibold text-text dark:text-text-dark">-</Text>
        </Pressable>
        <Text className="min-w-12 text-center text-lg font-bold text-text dark:text-text-dark">
          {value.toFixed(decimals)}
        </Text>
        <Pressable
          onPress={() => onChange(clamp(value + step))}
          className="h-10 w-10 items-center justify-center rounded-full border border-border dark:border-border-dark"
        >
          <Text className="text-xl font-semibold text-text dark:text-text-dark">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
