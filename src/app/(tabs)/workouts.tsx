import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';

export default function Workouts() {
  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Workouts</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Your weekly plan and set-logging will live here.
        </Text>
      </View>
    </Screen>
  );
}
