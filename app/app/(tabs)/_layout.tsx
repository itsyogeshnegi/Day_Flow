import React from "react";
import { Image, Text } from "react-native";
import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";

export default function TabLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      screenOptions={({ route }) => {
        const titles: Record<string, string> = {
          index: "Today",
          tasks: "Tasks",
          calendar: "Calendar",
          more: "More",
        };
        const sectionTitle = titles[route.name] || route.name;

        return {
          tabBarActiveTintColor: theme.tabBarActive,
          tabBarInactiveTintColor: theme.tabBarInactive,
          tabBarStyle: {
            backgroundColor: theme.tabBar,
            borderTopColor: theme.tabBarBorder,
            height: 60,
            paddingBottom: 7,
            paddingTop: 7,
            borderTopWidth: 1,
            elevation: 0,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "500",
            letterSpacing: 0.1,
          },
          headerStyle: {
            backgroundColor: theme.background,
            borderBottomWidth: 1,
            borderBottomColor: theme.borderSubtle,
          },
          headerTintColor: theme.text,
          headerTitle: () => null,
          headerLeft: () => (
            <Image
              source={require("../../assets/images/icon.png")}
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                marginLeft: 16,
              }}
              resizeMode="cover"
            />
          ),
          headerRight: () => (
            <Text
              style={{
                color: theme.text,
                fontSize: 15,
                fontWeight: "600",
                letterSpacing: -0.2,
                marginRight: 16,
              }}
            >
              {sectionTitle}
            </Text>
          ),
          headerShadowVisible: false,
        };
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarLabel: "Today",
          tabBarIcon: ({ color, size }) => (
            <Feather name="sun" size={size || 20} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          tabBarLabel: "Tasks",
          tabBarIcon: ({ color, size }) => (
            <Feather name="check-square" size={size || 20} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendar",
          tabBarLabel: "Calendar",
          tabBarIcon: ({ color, size }) => (
            <Feather name="calendar" size={size || 20} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="focus"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarLabel: "More",
          tabBarIcon: ({ color, size }) => (
            <Feather name="grid" size={size || 20} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
