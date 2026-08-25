import { useState } from 'react';
import { Text, TextInput, View, useColorScheme, type TextInputProps } from 'react-native';

import { themeColors } from '@/lib/theme-colors';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function TextField({ label, error, ...inputProps }: TextFieldProps) {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const [isFocused, setIsFocused] = useState(false);

  const borderClassName = error
    ? 'border-danger dark:border-danger-dark'
    : isFocused
      ? ''
      : 'border-glass-border dark:border-glass-border-dark';

  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-text dark:text-text-dark">{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        textAlignVertical={inputProps.multiline ? 'top' : undefined}
        {...inputProps}
        onFocus={(e) => {
          setIsFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          inputProps.onBlur?.(e);
        }}
        className={
          'rounded-2xl border bg-glass-tint px-3 py-2.5 text-base text-text dark:bg-glass-tint-dark dark:text-text-dark ' +
          (inputProps.multiline ? 'min-h-24 ' : '') +
          borderClassName
        }
        style={isFocused && !error ? { borderColor: colors.primary } : undefined}
      />
      {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}
    </View>
  );
}
