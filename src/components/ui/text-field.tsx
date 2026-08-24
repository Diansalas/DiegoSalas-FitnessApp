import { Text, TextInput, View, type TextInputProps } from 'react-native';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function TextField({ label, error, ...inputProps }: TextFieldProps) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-text dark:text-text-dark">{label}</Text>
      <TextInput
        className={
          'rounded-lg border px-3 py-2.5 text-base text-text dark:text-text-dark ' +
          (inputProps.multiline ? 'min-h-24 ' : '') +
          (error
            ? 'border-danger dark:border-danger-dark'
            : 'border-border dark:border-border-dark')
        }
        placeholderTextColor="#a1a1aa"
        autoCapitalize="none"
        autoCorrect={false}
        textAlignVertical={inputProps.multiline ? 'top' : undefined}
        {...inputProps}
      />
      {error ? <Text className="text-sm text-danger dark:text-danger-dark">{error}</Text> : null}
    </View>
  );
}
