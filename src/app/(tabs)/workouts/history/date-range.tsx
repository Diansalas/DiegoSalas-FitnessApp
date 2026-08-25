import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View, useColorScheme } from 'react-native';
import { Calendar, type DateData } from 'react-native-calendars';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { getTodayISO } from '@/lib/date';
import { themeColors } from '@/lib/theme-colors';

export default function DateRangePicker() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? themeColors.dark : themeColors.light;
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);

  function handleDayPress(day: DateData) {
    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(day.dateString);
      setRangeEnd(null);
      return;
    }
    if (day.dateString < rangeStart) {
      setRangeStart(day.dateString);
    } else {
      setRangeEnd(day.dateString);
    }
  }

  function buildMarkedDates() {
    if (!rangeStart) return {};
    if (!rangeEnd) {
      return {
        [rangeStart]: {
          startingDay: true,
          endingDay: true,
          color: colors.primary,
          textColor: '#ffffff',
        },
      };
    }
    const marked: Record<
      string,
      { startingDay?: boolean; endingDay?: boolean; color: string; textColor: string }
    > = {};
    const cursor = new Date(`${rangeStart}T00:00:00`);
    const end = new Date(`${rangeEnd}T00:00:00`);
    while (cursor <= end) {
      const dateISO = cursor.toISOString().slice(0, 10);
      marked[dateISO] = {
        startingDay: dateISO === rangeStart,
        endingDay: dateISO === rangeEnd,
        color: colors.primary,
        textColor: '#ffffff',
      };
      cursor.setDate(cursor.getDate() + 1);
    }
    return marked;
  }

  return (
    <Screen>
      <View className="gap-4">
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Tap a start date, then an end date.
        </Text>
        <Calendar
          maxDate={getTodayISO()}
          markingType="period"
          markedDates={buildMarkedDates()}
          onDayPress={handleDayPress}
        />
        <Button
          label="Apply"
          disabled={!rangeStart || !rangeEnd}
          onPress={() => {
            router.replace({
              pathname: '/(tabs)/workouts/history',
              params: { rangeStart: rangeStart!, rangeEnd: rangeEnd! },
            });
          }}
        />
      </View>
    </Screen>
  );
}
