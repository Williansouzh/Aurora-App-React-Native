import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_600SemiBold,
  HankenGrotesk_700Bold,
} from '@expo-google-fonts/hanken-grotesk';
import { Newsreader_400Regular, Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { setAuthFailureCallback } from '@/lib/api';
import { ToastProvider } from '@/components/ui/ToastProvider';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AuthGuard() {
  const { isAuthenticated, isLoading, initialize, logout } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  // Registra callback de falha de auth no cliente HTTP
  useEffect(() => {
    setAuthFailureCallback(logout);
  }, [logout]);

  // Inicializa sessão ao abrir o app
  useEffect(() => {
    initialize();
  }, []);

  // Redireciona conforme estado de autenticação
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
    HankenGrotesk_700Bold,
    Newsreader_400Regular,
    Newsreader_500Medium,
  });

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthGuard />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="backlog" />
            <Stack.Screen name="goals/[id]" />
            <Stack.Screen name="weekly" />
            <Stack.Screen name="retrospectives" />
            <Stack.Screen name="evolution" />
            <Stack.Screen name="studies" />
            <Stack.Screen name="timeline" />
            <Stack.Screen name="gamification" />
            <Stack.Screen name="financings/[id]" />
            <Stack.Screen name="transactions" />
            <Stack.Screen name="accounts" />
            <Stack.Screen name="categories" />
            <Stack.Screen name="budgets" />
            <Stack.Screen name="financings/index" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="admin" />
            <Stack.Screen name="+not-found" />
          </Stack>
        </ToastProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
