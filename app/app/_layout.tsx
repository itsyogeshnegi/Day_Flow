import React, { useState } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/clerk-expo";
import { ThemeProvider, useTheme } from "@/theme/ThemeContext";
import { tokenCache } from "@/services/auth/tokenCache";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      retry: 1,
    },
  },
});

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "pk_test_Y2xlcmsuZGF5Zmxvdy5hcHAk";

function RootNavigation() {
  const { theme, isDark } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.surface },
          headerTintColor: theme.text,
          headerTitleStyle: { fontWeight: "700", fontSize: 16 },
          contentStyle: { backgroundColor: theme.background },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="habits/index"
          options={{ title: "Habit Tracker & Streaks" }}
        />
        <Stack.Screen
          name="notes/index"
          options={{ title: "Interview Notes & PKM" }}
        />
        <Stack.Screen
          name="analytics/index"
          options={{ title: "Productivity Analytics" }}
        />
        <Stack.Screen
          name="settings/index"
          options={{ title: "Application Settings" }}
        />
        <Stack.Screen
          name="(auth)/sign-in"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="(auth)/sign-up"
          options={{ headerShown: false }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        tokenCache={tokenCache}
      >
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <RootNavigation />
          </ThemeProvider>
        </QueryClientProvider>
      </ClerkProvider>
    </ErrorBoundary>
  );
}
