import React, { useEffect } from "react";
import { AppState } from "react-native";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/clerk-expo";
import { ThemeProvider, useTheme } from "@/theme/ThemeContext";
import { tokenCache } from "@/services/auth/tokenCache";
import { ApiClient } from "@/services/api/client";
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
  const router = useRouter();

  useEffect(() => {
    ApiClient.onSessionExpired(() => {
      router.replace("/(auth)/sign-in" as any);
    });

    const checkAuth = async () => {
      const expired = await ApiClient.isSessionExpired();
      const token = await ApiClient.getToken();
      if (expired || !token) {
        if (expired) {
          await ApiClient.clearSession();
        }
        router.replace("/(auth)/sign-in" as any);
      }
    };

    void checkAuth();
    const sub = AppState.addEventListener("change", (state: string) => {
      if (state === "active") {
        void checkAuth();
      }
    });

    return () => {
      ApiClient.onSessionExpired(null);
      sub.remove();
    };
  }, [router]);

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
          name="shopping/index"
          options={{ title: "Shopping & Groceries" }}
        />
        <Stack.Screen
          name="wishlist/index"
          options={{ title: "Wish List" }}
        />
        <Stack.Screen
          name="cashflow/index"
          options={{ title: "Money Plan" }}
        />
        <Stack.Screen
          name="fitness/index"
          options={{ title: "Food & Fitness" }}
        />
        <Stack.Screen
          name="interviews/index"
          options={{ title: "Interviews & Schedule" }}
        />
        <Stack.Screen
          name="subscriptions/index"
          options={{ title: "Subscriptions & EMIs" }}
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
