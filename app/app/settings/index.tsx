import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@clerk/clerk-expo";
import { useTheme } from "@/theme/ThemeContext";
import { ApiClient } from "@/services/api/client";
import {
  Card,
  Badge,
  Button,
  Input,
  SectionHeader,
} from "@/components/ui/NativeComponents";
import { useUserProfile, useUpdateUserProfile } from "@/hooks/useUser";
import { NotificationService } from "@/services/notifications/notificationService";

const TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Tokyo",
];

export default function SettingsScreen() {
  const { theme, themeMode, setThemeMode } = useTheme();
  const { signOut, isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useUserProfile();
  const updateProfileMutation = useUpdateUserProfile();

  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [dailyFocusGoal, setDailyFocusGoal] = useState("100");

  useEffect(() => {
    if (profile) {
      if (profile.name) setName(profile.name);
      if (profile.timezone) setTimezone(profile.timezone);
      if (profile.focusSettings?.dailyFocusGoalMinutes) {
        setDailyFocusGoal(String(profile.focusSettings.dailyFocusGoalMinutes));
      }
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    try {
      const goalMinutes = parseInt(dailyFocusGoal, 10) || 100;
      await updateProfileMutation.mutateAsync({
        name: name.trim() || undefined,
        timezone,
        focusSettings: {
          ...(profile?.focusSettings || {
            focusDuration: 25,
            shortBreakDuration: 5,
            longBreakDuration: 15,
            longBreakInterval: 4,
            autoStartBreaks: false,
            autoStartFocus: false,
            soundEnabled: true,
            notificationEnabled: true,
          }),
          dailyFocusGoalMinutes: goalMinutes,
        },
      });
      Alert.alert("Success", "Profile preferences synchronized.");
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to update profile.");
    }
  };

  const performSignOut = async () => {
    try {
      await ApiClient.clearSession();
    } catch {
      // ignore storage errors
    }
    try {
      queryClient.clear();
    } catch {
      // ignore cache errors
    }
    try {
      if (isSignedIn && signOut) {
        await signOut();
      }
    } catch {
      // ignore Clerk errors when using DayFlow session auth
    }
    router.replace("/(auth)/sign-in" as any);
  };

  const handleSignOut = async () => {
    if (Platform.OS === "web") {
      await performSignOut();
      return;
    }

    Alert.alert("Sign Out", "Are you sure you want to sign out of DayFlow?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => {
          void performSignOut();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      {/* User Identity Card */}
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: theme.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#FFF", fontSize: 20, fontWeight: "bold" }}>
            {(profile?.name || "U")[0].toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>
            {profile?.name || "DayFlow Engineer"}
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
            {profile?.email || "engineer@dayflow.dev"}
          </Text>
        </View>
      </Card>

      {/* Theme Preferences */}
      <SectionHeader title="Appearance & Theme" />
      <Card>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {(["system", "dark", "light"] as const).map((mode) => {
            const isSelected = themeMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => setThemeMode(mode)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  alignItems: "center",
                  borderRadius: 10,
                  backgroundColor: isSelected ? theme.primary : theme.inputBackground,
                  borderWidth: 1,
                  borderColor: isSelected ? theme.primary : theme.border,
                }}
              >
                <Text
                  style={{
                    color: isSelected ? "#FFF" : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                    textTransform: "capitalize",
                  }}
                >
                  {mode}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      {/* Focus & Productivity Preferences */}
      <SectionHeader title="Productivity & Timezone" />
      <Card>
        <Input
          label="Display Name"
          value={name}
          onChangeText={setName}
          placeholder="Your Name"
        />

        <Input
          label="Daily Focus Target (Minutes)"
          value={dailyFocusGoal}
          onChangeText={setDailyFocusGoal}
          keyboardType="numeric"
          placeholder="100"
        />

        {/* Timezone Selection */}
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
          Timezone
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 14 }}>
          {TIMEZONES.map((tz) => {
            const isSelected = timezone === tz;
            return (
              <TouchableOpacity
                key={tz}
                onPress={() => setTimezone(tz)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 10,
                  backgroundColor: isSelected ? theme.primary : theme.inputBackground,
                  borderWidth: 1,
                  borderColor: isSelected ? theme.primary : theme.border,
                }}
              >
                <Text
                  style={{
                    color: isSelected ? "#FFF" : theme.textSecondary,
                    fontSize: 11,
                    fontWeight: "600",
                  }}
                >
                  {tz}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Button
          title="Save Preferences"
          onPress={handleSaveProfile}
          loading={updateProfileMutation.isPending}
          size="sm"
        />
      </Card>

      {/* Permissions & Security */}
      <SectionHeader title="System Permissions" />
      <Card>
        <TouchableOpacity
          onPress={async () => {
            const granted = await NotificationService.requestPermissions();
            Alert.alert(
              "Notification Permission",
              granted ? "Push & local notifications are enabled!" : "Notifications are disabled."
            );
          }}
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View>
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600" }}>
              Device Notifications
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 11, marginTop: 2 }}>
              Used for scheduled event reminders and Pomodoro timer intervals
            </Text>
          </View>
          <Feather name="bell" size={18} color={theme.primary} />
        </TouchableOpacity>
      </Card>

      {/* Sign Out Action */}
      <View style={{ marginTop: 20 }}>
        <Button
          title="Sign Out"
          variant="destructive"
          onPress={handleSignOut}
        />
      </View>
    </ScrollView>
  );
}
