import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient } from '@tanstack/react-query';

// TanStack Query doesn't know about React Native connectivity changes on
// its own (unlike the browser's navigator.onLine) -- this is what lets
// paused/offline mutations (see src/lib/offline-mutations.ts) actually
// resume the moment the device reconnects.
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(!!state.isConnected);
  });
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});
