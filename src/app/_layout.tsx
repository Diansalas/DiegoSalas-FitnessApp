import '@/app/global.css';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { SessionProvider, useSession } from '@/context/session-context';
import { useNotificationSync } from '@/hooks/use-notification-sync';
import { registerOfflineMutationDefaults } from '@/lib/offline-mutations';
import { queryClient } from '@/lib/queryClient';

SplashScreen.preventAutoHideAsync();

// Must run before any persisted mutation can resume -- a mutationFn
// trapped in a component closure is lost on restart; this re-registers
// them by key so a paused workout-logging mutation can pick up where it
// left off. See src/lib/offline-mutations.ts.
registerOfflineMutationDefaults();

const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
});

function RootNavigator() {
  const { loading } = useSession();
  useNotificationSync();

  useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync();
    }
  }, [loading]);

  if (loading) {
    return null;
  }

  return <Slot />;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{ persister: asyncStoragePersister }}
        onSuccess={() => {
          // Fires once the persisted cache has been restored -- this is
          // what actually lets a workout-logging mutation queued before
          // the app was killed pick back up now that it's running again.
          queryClient.resumePausedMutations();
        }}
      >
        <SessionProvider>
          <RootNavigator />
        </SessionProvider>
      </PersistQueryClientProvider>
    </ThemeProvider>
  );
}
