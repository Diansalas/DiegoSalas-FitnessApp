import { ActivityIndicator, Pressable, Text } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
};

const VARIANT_CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-primary dark:bg-primary-dark',
  secondary: 'border border-border bg-surface dark:border-border-dark dark:bg-surface-dark',
  destructive: 'bg-danger dark:bg-danger-dark',
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-primary-foreground',
  secondary: 'text-text dark:text-text-dark',
  destructive: 'text-primary-foreground',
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
        VARIANT_CONTAINER[variant] +
        (isDisabled ? ' opacity-50' : '')
      }
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? undefined : '#ffffff'} />
      ) : (
        <Text className={'text-base font-semibold ' + VARIANT_TEXT[variant]}>{label}</Text>
      )}
    </Pressable>
  );
}
