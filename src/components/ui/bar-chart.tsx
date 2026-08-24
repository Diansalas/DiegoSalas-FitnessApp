import { ScrollView, Text, View } from 'react-native';

type BarChartDatum = {
  label: string;
  value: number;
};

type BarChartProps = {
  data: BarChartDatum[];
  height?: number;
  valueFormatter?: (value: number) => string;
};

// Bars get a fixed width rather than flex-1 so a long range (e.g. the "Year"
// preset, which can produce 50+ weekly buckets) scrolls horizontally instead
// of squeezing every bar into illegibility.
const BAR_WIDTH = 40;

export function BarChart({ data, height = 120, valueFormatter }: BarChartProps) {
  if (data.length === 0) {
    return null;
  }

  const maxValue = Math.max(1, ...data.map((d) => d.value));

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row items-end gap-2" style={{ height: height + 40 }}>
        {data.map((datum, index) => (
          <View
            key={`${datum.label}-${index}`}
            className="items-center gap-1"
            style={{ width: BAR_WIDTH }}
          >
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
    </ScrollView>
  );
}
