import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Screen } from '@/components/ui/screen';
import { useSession } from '@/context/session-context';
import { useProfile } from '@/hooks/use-profile';
import { supabase } from '@/lib/supabase';

export default function Settings() {
  const router = useRouter();
  const { session } = useSession();
  const profile = useProfile();

  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-2xl font-bold text-text dark:text-text-dark">Settings</Text>
        <Text className="text-base text-text-muted dark:text-text-muted-dark">
          Signed in as {session?.user.email}
        </Text>
      </View>

      {profile.isLoading ? (
        <ActivityIndicator />
      ) : profile.error ? (
        <ErrorState message="Couldn't load your profile." onRetry={() => profile.refetch()} />
      ) : profile.data?.role === 'admin' ? (
        <Card onPress={() => router.push('/(tabs)/settings/admin')}>
          <Text className="text-base font-semibold text-text dark:text-text-dark">Back Office</Text>
          <Text className="text-sm text-text-muted dark:text-text-muted-dark">
            Edit meal generation, nutrition formula, and AI coach settings.
          </Text>
        </Card>
      ) : null}

      <Button label="Sign out" variant="secondary" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}
