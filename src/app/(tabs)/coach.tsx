import { Text, View } from 'react-native';

import { Screen } from '@/components/ui/screen';

export default function Coach() {
  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Coach</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Your AI coach onboarding and check-ins will live here.
        </Text>
      </View>
    </Screen>
  );
}
