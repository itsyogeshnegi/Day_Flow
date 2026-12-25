import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import { Card } from "@/components/ui/NativeComponents";
import { ApiClient } from "@/services/api/client";

interface MenuItem {
  title: string;
  desc: string;
  route: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

export default function MoreScreen() {
  const { theme, isDark } = useTheme();
  const router = useRouter();

  const menuItems: MenuItem[] = [
    {
      title: "Habit Tracker & Streaks",
      desc: "Compound routines, check-ins, and streak records",
      route: "/habits",
      icon: "zap",
      color: theme.warning,
    },
    {
      title: "Shopping & Groceries",
      desc: "Lists by date, Medicines category, offline check-offs",
      route: "/shopping",
      icon: "shopping-cart",
      color: theme.success,
    },
    {
      title: "Wish List",
      desc: "Big Wishes & Small Wishes with links and start dates",
      route: "/wishlist",
      icon: "gift",
      color: theme.warning,
    },
    {
      title: "Money Plan",
      desc: "Monthly cashflow gauge, income, EMIs, and savings",
      route: "/cashflow",
      icon: "dollar-sign",
      color: theme.success,
    },
    {
      title: "Food & Fitness",
      desc: "Daily calorie log, meals, and workouts",
      route: "/fitness",
      icon: "activity",
      color: theme.info,
    },
    {
      title: "Interviews & Schedule",
      desc: "Company rounds, dates, and status tracking",
      route: "/interviews",
      icon: "briefcase",
      color: theme.primary,
    },
    {
      title: "Subscriptions & EMIs",
      desc: "Recurring bills, due dates, and monthly commitments",
      route: "/subscriptions",
      icon: "repeat",
      color: theme.warning,
    },
    {
      title: "Interview Notes & PKM",
      desc: "System design, DSA concepts, and Question Bank",
      route: "/notes",
      icon: "book-open",
      color: theme.info,
    },
    {
      title: "Productivity Analytics",
      desc: "Scores, velocity trends, and period comparisons",
      route: "/analytics",
      icon: "bar-chart-2",
      color: theme.primary,
    },
    {
      title: "Application Settings",
      desc: "Theme, timezone, focus goals, and account profile",
      route: "/settings",
      icon: "settings",
      color: theme.textSecondary,
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800", marginBottom: 14 }}>
        Workspace Ecosystem
      </Text>

      {menuItems.map((item) => (
        <TouchableOpacity
          key={item.route}
          activeOpacity={0.7}
          onPress={() => router.push(item.route as any)}
          style={{ marginBottom: 10 }}
        >
          <Card style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, flex: 1, marginRight: 8 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: theme.inputBackground,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Feather name={item.icon} size={20} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                  {item.title}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 11, marginTop: 2 }}>
                  {item.desc}
                </Text>
              </View>
            </View>
            <Feather name="chevron-right" size={18} color={theme.textSecondary} />
          </Card>
        </TouchableOpacity>
      ))}

      {/* System Telemetry Card */}
      <Card style={{ marginTop: 14, backgroundColor: isDark ? "#0D1322" : "#F8FAFC" }}>
        <Text style={{ color: theme.text, fontSize: 13, fontWeight: "700" }}>
          DayFlow System Telemetry
        </Text>
        <View style={{ gap: 4, marginTop: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>API Target:</Text>
            <Text style={{ color: theme.text, fontSize: 11, fontWeight: "600" }}>
              {ApiClient.getBaseUrl()}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Platform:</Text>
            <Text style={{ color: theme.text, fontSize: 11, fontWeight: "600", textTransform: "capitalize" }}>
              {Platform.OS} {Platform.Version}
            </Text>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Release Build:</Text>
            <Text style={{ color: theme.success, fontSize: 11, fontWeight: "700" }}>
              v1.0.0 Production-Ready
            </Text>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}
