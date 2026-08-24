import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';

export default function Meals() {
  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Meals</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Meal generation and your recipe library will live here.
        </Text>
      </View>
    </Screen>
  );
}
