import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { useSession } from '@/context/session-context';
import { supabase } from '@/lib/supabase';

export default function Settings() {
  const { session } = useSession();

  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Settings</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Signed in as {session?.user.email}
        </Text>
      </View>

      <Button label="Sign out" variant="secondary" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}
