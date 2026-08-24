import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/context/session-context';

export default function AuthLayout() {
  const { session } = useSession();

  if (session) {
    return <Redirect href="/(tabs)/today" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
