import { ScrollView, Text, useColorScheme, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { themeColors } from '@/lib/theme-colors';

type LineChartDatum = {
  label: string;
  value: number;
};

type LineChartProps = {
  data: LineChartDatum[];
  height?: number;
  valueFormatter?: (value: number) => string;
};

// Each point gets a fixed-width column (matching BarChart's convention) so a
// long range scrolls horizontally instead of squeezing into illegibility,
// and so the line/dots line up exactly with their labels underneath.
const COLUMN_WIDTH = 56;
const POINT_RADIUS = 4;

export function LineChart({ data, height = 120, valueFormatter }: LineChartProps) {
  const isDark = useColorScheme() === 'dark';
  const lineColor = isDark ? themeColors.dark.primary : themeColors.light.primary;

  if (data.length === 0) {
    return null;
  }

  const maxValue = Math.max(...data.map((d) => d.value));
  const minValue = Math.min(...data.map((d) => d.value));
  const valueRange = maxValue - minValue || 1;

  const width = data.length * COLUMN_WIDTH;
  const points = data.map((datum, index) => ({
    x: index * COLUMN_WIDTH + COLUMN_WIDTH / 2,
    y:
      height - ((datum.value - minValue) / valueRange) * (height - POINT_RADIUS * 2) - POINT_RADIUS,
    datum,
  }));

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ width }}>
        <Svg width={width} height={height}>
          <Polyline
            points={points.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={lineColor}
            strokeWidth={2}
          />
          {points.map((p, index) => (
            <Circle key={index} cx={p.x} cy={p.y} r={POINT_RADIUS} fill={lineColor} />
          ))}
        </Svg>
        <View className="flex-row">
          {points.map((p, index) => (
            <View key={index} className="items-center gap-1" style={{ width: COLUMN_WIDTH }}>
              <Text className="text-xs text-text-muted dark:text-text-muted-dark">
                {valueFormatter ? valueFormatter(p.datum.value) : p.datum.value}
              </Text>
              <Text className="text-xs text-text-muted dark:text-text-muted-dark" numberOfLines={1}>
                {p.datum.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
