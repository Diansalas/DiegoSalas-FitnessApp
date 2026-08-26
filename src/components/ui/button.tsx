import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { ActivityIndicator, Pressable, Text, useColorScheme } from 'react-native';

import { themeColors } from '@/lib/theme-colors';

type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'light';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-primary-foreground',
  secondary: 'text-text dark:text-text-dark',
  destructive: 'text-primary-foreground',
  light: 'text-black',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}: ButtonProps) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const isDisabled = disabled || loading;

  const content = loading ? (
    <ActivityIndicator
      color={variant === 'secondary' ? colors.text : variant === 'light' ? '#000000' : '#ffffff'}
    />
  ) : (
    <Text className={'text-base font-semibold ' + VARIANT_TEXT[variant]}>{label}</Text>
  );

  if (variant === 'primary') {
    // Shadow lives on this outer Pressable, not on the gradient itself --
    // `overflow-hidden` (needed on the gradient to clip it to the pill
    // shape) would otherwise clip the shadow too and make it invisible.
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        className={isDisabled ? 'opacity-50' : ''}
        style={{
          shadowColor: colors.primary,
          shadowOpacity: 0.45,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        <LinearGradient
          colors={[colors.primary, colors.accentTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="items-center justify-center overflow-hidden rounded-full px-4 py-3"
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  if (variant === 'secondary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        className={'overflow-hidden rounded-full' + (isDisabled ? ' opacity-50' : '')}
      >
        <BlurView
          intensity={40}
          tint="dark"
          className="items-center justify-center rounded-full border border-glass-border px-4 py-3 dark:border-glass-border-dark"
        >
          {content}
        </BlurView>
      </Pressable>
    );
  }

  // "light" -- a solid white pill with a visible shadow, reserved for CTAs
  // sitting directly on a full-bleed photo (Cook Mode) where the app's usual
  // gradient pill reads as too low-contrast/flat against a busy backdrop.
  if (variant === 'light') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        className={
          'items-center justify-center rounded-full bg-white px-4 py-3' +
          (isDisabled ? ' opacity-50' : '')
        }
        style={{
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
          elevation: 5,
        }}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={
        'items-center justify-center rounded-full bg-danger px-4 py-3 dark:bg-danger-dark' +
        (isDisabled ? ' opacity-50' : '')
      }
    >
      {content}
    </Pressable>
  );
}
