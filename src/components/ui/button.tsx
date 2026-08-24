import { ActivityIndicator, Pressable, Text } from 'react-native';

type ButtonVariant = 'primary' | 'secondary';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={
        'items-center justify-center rounded-xl px-4 py-3 ' +
        (variant === 'primary'
          ? 'bg-primary dark:bg-primary-dark'
          : 'border border-border bg-surface dark:border-border-dark dark:bg-surface-dark') +
        (isDisabled ? ' opacity-50' : '')
      }
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#ffffff' : undefined} />
      ) : (
        <Text
          className={
            'text-base font-semibold ' +
            (variant === 'primary' ? 'text-primary-foreground' : 'text-text dark:text-text-dark')
          }
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
