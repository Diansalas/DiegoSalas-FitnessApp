import { ActivityIndicator, Pressable, Text, useColorScheme } from 'react-native';

import { GlassSurface } from '@/components/ui/glass-surface';
import { themeColors } from '@/lib/theme-colors';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-black',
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
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const isDisabled = disabled || loading;

  const content = loading ? (
    <ActivityIndicator color={variant === 'primary' ? '#000000' : '#ffffff'} />
  ) : (
    <Text className={'text-base font-semibold ' + VARIANT_TEXT[variant]}>{label}</Text>
  );

  // A solid white pill with a soft colored glow -- a flat gradient bar (the
  // previous look) reads as a progress track, not a tappable button, on a
  // dark background. High-contrast fill + real shadow is what every design
  // reference uses for its main CTA, so this is now the one primary style
  // app-wide, not just in Cook Mode where it was first introduced.
  if (variant === 'primary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        className={
          'items-center justify-center rounded-full bg-white px-4 py-3' +
          (isDisabled ? ' opacity-50' : '')
        }
        style={{
          shadowColor: colors.primary,
          shadowOpacity: 0.5,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }}
      >
        {content}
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
        <GlassSurface
          intensity={40}
          backgroundColor="rgba(255,255,255,0.06)"
          className="items-center justify-center rounded-full border border-glass-border px-4 py-3 dark:border-glass-border-dark"
        >
          {content}
        </GlassSurface>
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
