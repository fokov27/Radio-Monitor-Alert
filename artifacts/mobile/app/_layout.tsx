import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { Alert } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ScannerProvider } from "@/context/ScannerContext";
import { PlayerProvider } from "@/context/PlayerContext";
import { initializeRevenueCat, SubscriptionProvider } from "@/lib/revenuecat";
import { configureNotificationHandler } from "@/lib/notifications";
import { registerBackgroundTask } from "@/hooks/useScannerEngine";
import { ScannerEngineMount } from "@/components/ScannerEngineMount";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// Register the background task module-level (before any component mounts)
try {
  registerBackgroundTask();
} catch {}

// Configure notifications
configureNotificationHandler();

// Initialize RevenueCat
try {
  initializeRevenueCat();
} catch (err: any) {
  // Keys not configured yet — silently skip
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="channel-picker" options={{ presentation: "modal", headerShown: false }} />
      <Stack.Screen name="alert-detail" options={{ presentation: "modal", headerShown: false }} />
      <Stack.Screen name="paywall" options={{ presentation: "modal", headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <ScannerProvider>
            <PlayerProvider>
              <SubscriptionProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <ScannerEngineMount />
                  <RootLayoutNav />
                </GestureHandlerRootView>
              </SubscriptionProvider>
            </PlayerProvider>
          </ScannerProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
