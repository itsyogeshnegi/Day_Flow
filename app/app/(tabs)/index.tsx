import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import {
  Card,
  Badge,
  Button,
  Checkbox,
  ProgressBar,
  SectionHeader,
  EmptyState,
} from "@/components/ui/NativeComponents";
import { useTasks, useToggleTaskComplete } from "@/hooks/useTasks";
import { useTodayHabits, useCheckInHabit } from "@/hooks/useHabits";
import { useActiveFocusSession } from "@/hooks/useFocus";
import { useEvents } from "@/hooks/useCalendar";
import { useAnalyticsSummary } from "@/hooks/useAnalytics";

export default function TodayScreen() {
  const { theme, isDark } = useTheme();
  const router = useRouter();

  const {
    data: tasks = [],
    isLoading: tasksLoading,
    refetch: refetchTasks,
  } = useTasks({ dueToday: true });

  const {
    data: todayHabits = [],
    isLoading: habitsLoading,
    refetch: refetchHabits,
  } = useTodayHabits();

  const {
    data: activeSession,
    isLoading: focusLoading,
    refetch: refetchFocus,
  } = useActiveFocusSession();

  const {
    data: events = [],
    isLoading: eventsLoading,
    refetch: refetchEvents,
  } = useEvents();

  const {
    data: analytics,
    refetch: refetchAnalytics,
  } = useAnalyticsSummary("today");

  const toggleTaskMutation = useToggleTaskComplete();
  const checkInHabitMutation = useCheckInHabit();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchTasks(),
      refetchHabits(),
      refetchFocus(),
      refetchEvents(),
      refetchAnalytics(),
    ]);
    setRefreshing(false);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeHabits = Array.isArray(todayHabits) ? todayHabits : [];
  const safeEvents = Array.isArray(events) ? events : [];
  const completedTasks = safeTasks.filter((t) => t.status === "completed").length;
  const taskProgress = safeTasks.length > 0 ? Math.round((completedTasks / safeTasks.length) * 100) : 0;
  const todayDateKey = new Date().toISOString().split("T")[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primary}
        />
      }
    >
      {/* Header Greeting */}
      <View style={{ marginBottom: 16 }}>
        <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: "600", textTransform: "uppercase" }}>
          {formattedDate}
        </Text>
        <Text style={{ color: theme.text, fontSize: 24, fontWeight: "800", marginTop: 2 }}>
          {getGreeting()} 👋
        </Text>
      </View>

      {/* Daily Score & Progress Banner */}
      <Card
        style={{
          backgroundColor: isDark ? "#121929" : "#EEF2FF",
          borderColor: isDark ? "#1E293B" : "#C7D2FE",
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <View>
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
              Daily Execution Velocity
            </Text>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800", marginTop: 2 }}>
              {completedTasks} of {tasks.length} tasks completed
            </Text>
          </View>
          <View
            style={{
              backgroundColor: theme.primary,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: 14 }}>
              {taskProgress}%
            </Text>
          </View>
        </View>
        <ProgressBar progress={taskProgress} height={6} />
      </Card>

      {/* Focus Timer Status Card */}
      <Card
        onPress={() => router.push("/focus" as any)}
        style={{
          borderLeftWidth: 4,
          borderLeftColor: activeSession?.status === "running" ? theme.success : theme.primary,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: activeSession?.status === "running" ? theme.successLight : theme.primaryLight,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Feather
                name="clock"
                size={18}
                color={activeSession?.status === "running" ? theme.success : theme.primary}
              />
            </View>
            <View>
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
                {activeSession?.status === "running"
                  ? "Flow State in Progress"
                  : activeSession?.status === "paused"
                  ? "Focus Session Paused"
                  : "Deep Focus Pomodoro"}
              </Text>
              <Text style={{ color: theme.textSecondary, fontSize: 11, marginTop: 1 }}>
                {activeSession?.taskTitle
                  ? `Active on: ${activeSession.taskTitle}`
                  : "Tap to launch a 25-minute focus session"}
              </Text>
            </View>
          </View>
          <Feather name="chevron-right" size={18} color={theme.textSecondary} />
        </View>
      </Card>

      {/* Today's Tasks */}
      <SectionHeader
        title="Today's Deliverables"
        count={tasks.length}
        actionText="View all"
        onAction={() => router.push("/tasks" as any)}
      />

      {tasks.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center", paddingVertical: 8 }}>
            No deliverables scheduled for today. Great work or plan ahead!
          </Text>
        </Card>
      ) : (
        tasks.slice(0, 5).map((task) => (
          <Card key={task._id} style={{ marginBottom: 8, paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Checkbox
                checked={task.status === "completed"}
                onToggle={() =>
                  toggleTaskMutation.mutate({
                    id: task._id,
                    isCompleted: task.status === "completed",
                  })
                }
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: task.status === "completed" ? theme.textMuted : theme.text,
                    fontSize: 14,
                    fontWeight: "600",
                    textDecorationLine: task.status === "completed" ? "line-through" : "none",
                  }}
                >
                  {task.title}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <Badge
                    label={task.priority}
                    variant={
                      task.priority === "urgent"
                        ? "urgent"
                        : task.priority === "high"
                        ? "warning"
                        : "default"
                    }
                  />
                  {task.dueDateKey && (
                    <Text style={{ color: theme.textSecondary, fontSize: 10 }}>
                      Due {task.dueDateKey}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          </Card>
        ))
      )}

      {/* Today's Habits */}
      <SectionHeader
        title="Daily Habit Disciplines"
        count={safeHabits.length}
        actionText="Manage"
        onAction={() => router.push("/habits" as any)}
      />

      {safeHabits.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center", paddingVertical: 8 }}>
            No daily habits configured. Build compounding daily routines!
          </Text>
        </Card>
      ) : (
        safeHabits.slice(0, 4).map((item) => (
          <Card key={item.habit?._id || item.habit?.id} style={{ marginBottom: 8, paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
                  {item.habit?.name || "Habit"}
                </Text>
                <Text style={{ color: theme.urgent, fontSize: 11, marginTop: 2, fontWeight: "600" }}>
                  🔥 Streak: {item.streak || item.habit?.streakCurrent || 0} days
                </Text>
              </View>
              <Button
                title={item.status === "completed" ? "Completed ✓" : "Check-in"}
                variant={item.status === "completed" ? "outline" : "primary"}
                size="sm"
                onPress={() =>
                  checkInHabitMutation.mutate({
                    habitId: item.habit._id || item.habit.id,
                    dateKey: todayDateKey,
                    status: "completed",
                  })
                }
              />
            </View>
          </Card>
        ))
      )}

      {/* Upcoming Events */}
      {safeEvents.length > 0 && (
        <>
          <SectionHeader
            title="Schedule & Events"
            count={safeEvents.length}
            actionText="Calendar"
            onAction={() => router.push("/calendar" as any)}
          />
          {safeEvents.slice(0, 3).map((event) => (
            <Card key={event._id} style={{ marginBottom: 8 }}>
              <Text style={{ color: theme.text, fontSize: 13, fontWeight: "700" }}>
                {event.title}
              </Text>
              <Text style={{ color: theme.primary, fontSize: 11, marginTop: 2, fontWeight: "600" }}>
                {new Date(event.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} –{" "}
                {new Date(event.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
