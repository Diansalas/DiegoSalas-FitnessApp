import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';

export default function Today() {
  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Today</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Your meal plan and workout for today will show up here.
        </Text>
      </View>
    </Screen>
  );
}
