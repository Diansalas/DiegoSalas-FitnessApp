import { Pressable, Text, View } from 'react-native';

type ChipVariant = 'default' | 'selected' | 'success' | 'warning' | 'danger' | 'info';

type ChipProps = {
  label: string;
  onPress?: () => void;
  variant?: ChipVariant;
  disabled?: boolean;
};

const VARIANT_CONTAINER: Record<ChipVariant, string> = {
  default: 'border border-border bg-surface dark:border-border-dark dark:bg-surface-dark',
  selected: 'bg-primary dark:bg-primary-dark',
  success: 'bg-success/15 dark:bg-success-dark/20',
  warning: 'bg-warning/15 dark:bg-warning-dark/20',
  danger: 'bg-danger/15 dark:bg-danger-dark/20',
  info: 'bg-info/15 dark:bg-info-dark/20',
};

const VARIANT_TEXT: Record<ChipVariant, string> = {
  default: 'text-text dark:text-text-dark',
  selected: 'text-primary-foreground',
  success: 'text-success dark:text-success-dark',
  warning: 'text-warning dark:text-warning-dark',
  danger: 'text-danger dark:text-danger-dark',
  info: 'text-info dark:text-info-dark',
};

export function Chip({ label, onPress, variant = 'default', disabled = false }: ChipProps) {
  const containerClassName =
    'self-start rounded-full px-3 py-1.5 ' +
    VARIANT_CONTAINER[variant] +
    (disabled ? ' opacity-50' : '');
  const textClassName = 'text-sm font-medium ' + VARIANT_TEXT[variant];

  if (onPress) {
    return (
      <Pressable onPress={onPress} disabled={disabled} className={containerClassName}>
        <Text className={textClassName}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View className={containerClassName}>
      <Text className={textClassName}>{label}</Text>
    </View>
  );
}
