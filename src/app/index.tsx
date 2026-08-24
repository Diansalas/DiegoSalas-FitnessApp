import { Redirect } from 'expo-router';

import { useSession } from '@/context/session-context';

export default function Index() {
  const { session } = useSession();

  return <Redirect href={session ? '/(tabs)/today' : '/(auth)/sign-in'} />;
}
