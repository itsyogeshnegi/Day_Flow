import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import { SectionHeader } from "@/components/ui/NativeComponents";

interface MenuItem {
  title: string;
  route: string;
  icon: keyof typeof Feather.glyphMap;
}

const GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "Daily",
    items: [
      { title: "Habits", route: "/habits", icon: "zap" },
      { title: "Shopping", route: "/shopping", icon: "shopping-cart" },
      { title: "Wish List", route: "/wishlist", icon: "gift" },
      { title: "Food & Fitness", route: "/fitness", icon: "activity" },
    ],
  },
  {
    title: "Finance & Work",
    items: [
      { title: "Money Plan", route: "/cashflow", icon: "dollar-sign" },
      { title: "Subscriptions", route: "/subscriptions", icon: "repeat" },
      { title: "Interviews", route: "/interviews", icon: "briefcase" },
      { title: "Notes", route: "/notes", icon: "book-open" },
      { title: "Analytics", route: "/analytics", icon: "bar-chart-2" },
    ],
  },
  {
    title: "System",
    items: [
      { title: "Settings", route: "/settings", icon: "settings" },
    ],
  },
];

export default function MoreScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      {GROUPS.map((group) => (
        <View key={group.title}>
          <SectionHeader title={group.title} />
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: theme.border,
              overflow: "hidden",
            }}
          >
            {group.items.map((item, idx) => (
              <TouchableOpacity
                key={item.route}
                activeOpacity={0.65}
                onPress={() => router.push(item.route as any)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  borderBottomWidth: idx < group.items.length - 1 ? 1 : 0,
                  borderBottomColor: theme.borderSubtle,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Feather name={item.icon} size={17} color={theme.textSecondary} />
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 15,
                      fontWeight: "500",
                    }}
                  >
                    {item.title}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
