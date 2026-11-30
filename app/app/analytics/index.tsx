import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import {
  Card,
  Badge,
  ProgressBar,
  SectionHeader,
  EmptyState,
} from "@/components/ui/NativeComponents";
import { useAnalyticsSummary } from "@/hooks/useAnalytics";

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "last_7_days", label: "Last 7 Days" },
  { id: "last_30_days", label: "Last 30 Days" },
  { id: "this_week", label: "This Week" },
  { id: "this_month", label: "This Month" },
];

export default function AnalyticsScreen() {
  const { theme, isDark } = useTheme();
  const [period, setPeriod] = useState("last_7_days");

  const {
    data: summary,
    isLoading,
    refetch,
    isRefetching,
  } = useAnalyticsSummary(period);

  const score = summary?.productivityScore?.score ?? 0;
  const taskRate = summary?.tasks?.completionRate ?? 0;
  const focusMinutes = summary?.focus?.totalFocusMinutes ?? 0;
  const focusHours = Math.round((focusMinutes / 60) * 10) / 10;
  const habitConsistency = summary?.habits?.consistencyPercentage ?? 0;
  const overdueCount = summary?.tasks?.overdueCount ?? 0;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Period Selection Ribbon */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.border }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {PERIODS.map((p) => {
            const isSelected = period === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => setPeriod(p.id)}
                style={{
                  backgroundColor: isSelected ? theme.primary : theme.inputBackground,
                  borderColor: isSelected ? theme.primary : theme.border,
                  borderWidth: 1,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 10,
                }}
              >
                <Text
                  style={{
                    color: isSelected ? "#FFF" : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={theme.primary} />}
      >
        {/* Productivity Score Card */}
        <Card
          style={{
            backgroundColor: isDark ? "#111827" : "#EEF2FF",
            borderColor: isDark ? "#1F2937" : "#C7D2FE",
            padding: 20,
            alignItems: "center",
          }}
        >
          <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
            Productivity Telemetry Score
          </Text>
          <Text style={{ color: theme.text, fontSize: 48, fontWeight: "900", marginVertical: 6 }}>
            {score}
            <Text style={{ fontSize: 20, color: theme.textSecondary }}>/100</Text>
          </Text>

          <View style={{ width: "100%", marginTop: 8 }}>
            <ProgressBar progress={score} height={8} />
          </View>

          <Text style={{ color: theme.textSecondary, fontSize: 11, textAlign: "center", marginTop: 10 }}>
            {summary?.productivityScore?.explanation ||
              "Aggregated 40% tasks, 30% habits consistency, and 30% deep focus minutes."}
          </Text>
        </Card>

        {/* Core KPI Metrics Grid */}
        <SectionHeader title="Performance Metrics" />

        <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
          {/* Task Completion Rate */}
          <Card style={{ flex: 1, marginBottom: 0, padding: 14 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "600" }}>
              Task Completion
            </Text>
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: "800", marginTop: 4 }}>
              {taskRate}%
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 10, marginTop: 2 }}>
              {summary?.tasks?.completedCount ?? 0} done of {
                (summary?.tasks?.completedCount ?? 0) + (summary?.tasks?.remainingCount ?? 0)
              }
            </Text>
          </Card>

          {/* Deep Work Focus */}
          <Card style={{ flex: 1, marginBottom: 0, padding: 14 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "600" }}>
              Deep Work Focus
            </Text>
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: "800", marginTop: 4 }}>
              {focusHours}h
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 10, marginTop: 2 }}>
              {focusMinutes} productive mins
            </Text>
          </Card>
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
          {/* Habit Consistency */}
          <Card style={{ flex: 1, marginBottom: 0, padding: 14 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "600" }}>
              Habit Consistency
            </Text>
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: "800", marginTop: 4 }}>
              {habitConsistency}%
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 10, marginTop: 2 }}>
              {summary?.habits?.completedDaysCount ?? 0} completed days
            </Text>
          </Card>

          {/* Overdue Deliverables */}
          <Card style={{ flex: 1, marginBottom: 0, padding: 14 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "600" }}>
              Overdue Tasks
            </Text>
            <Text
              style={{
                color: overdueCount > 0 ? theme.urgent : theme.success,
                fontSize: 22,
                fontWeight: "800",
                marginTop: 4,
              }}
            >
              {overdueCount}
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 10, marginTop: 2 }}>
              {overdueCount > 0 ? "Requires attention" : "Deliverables clear"}
            </Text>
          </Card>
        </View>

        {/* Executive Observations */}
        {summary?.report?.observations && summary.report.observations.length > 0 && (
          <>
            <SectionHeader title="Executive Observations" />
            <Card>
              {summary.report.observations.map((obs, idx) => (
                <View
                  key={idx}
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 8,
                    paddingVertical: 6,
                    borderBottomWidth: idx < summary.report!.observations.length - 1 ? 1 : 0,
                    borderBottomColor: theme.borderSubtle,
                  }}
                >
                  <Text style={{ color: theme.primary, fontSize: 14 }}>•</Text>
                  <Text style={{ color: theme.text, fontSize: 12, flex: 1, lineHeight: 18 }}>
                    {obs}
                  </Text>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}
