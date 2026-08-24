import { Text, View } from 'react-native';

type BarChartDatum = {
  label: string;
  value: number;
};

type BarChartProps = {
  data: BarChartDatum[];
  height?: number;
  valueFormatter?: (value: number) => string;
};

export function BarChart({ data, height = 120, valueFormatter }: BarChartProps) {
  if (data.length === 0) {
    return null;
  }

  const maxValue = Math.max(1, ...data.map((d) => d.value));

  return (
    <View className="flex-row items-end gap-2" style={{ height: height + 40 }}>
      {data.map((datum, index) => (
        <View key={`${datum.label}-${index}`} className="flex-1 items-center gap-1">
          <Text className="text-xs text-text-muted dark:text-text-muted-dark">
            {valueFormatter ? valueFormatter(datum.value) : datum.value}
          </Text>
          <View
            className="w-full rounded-t-md bg-primary dark:bg-primary-dark"
            style={{ height: Math.max(4, (datum.value / maxValue) * height) }}
          />
          <Text className="text-xs text-text-muted dark:text-text-muted-dark" numberOfLines={1}>
            {datum.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
