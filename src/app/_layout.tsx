import '@/app/global.css';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/context/session-context';
import { useNotificationSync } from '@/hooks/use-notification-sync';
import { registerOfflineMutationDefaults } from '@/lib/offline-mutations';
import { queryClient } from '@/lib/queryClient';
import { themeColors } from '@/lib/theme-colors';

// The app is dark-only (see theme-colors.ts) regardless of OS setting, but
// React Navigation's own header/back-button chrome is a separate theming
// system that was still following the OS scheme -- on a phone in light
// mode, every native header (Recipe detail, Back Office screens, etc.)
// rendered as a plain white bar clashing with the rest of the app, which is
// what made the back arrow there hard to reconcile as part of the same
// screen. Forcing DarkTheme, retinted to this app's own palette, fixes both.
const NAVIGATION_THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: themeColors.dark.background,
    card: themeColors.dark.surface,
    text: themeColors.dark.text,
    border: 'rgba(255,255,255,0.14)',
    primary: themeColors.dark.primary,
  },
};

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
  return (
    <ThemeProvider value={NAVIGATION_THEME}>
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
