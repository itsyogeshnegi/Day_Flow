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
      <View style={{ marginBottom: 16, paddingTop: 4 }}>
        <Text
          style={{
            color: theme.textMuted,
            fontSize: 11,
            fontWeight: "600",
            textTransform: "uppercase",
            letterSpacing: 0.7,
          }}
        >
          {formattedDate}
        </Text>
        <Text
          style={{
            color: theme.text,
            fontSize: 22,
            fontWeight: "700",
            marginTop: 2,
            letterSpacing: -0.4,
          }}
        >
          {getGreeting()}
        </Text>
      </View>

      {/* Daily Progress Summary */}
      <Card style={{ padding: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }}>
          <View>
            <Text style={{ color: theme.textMuted, fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 }}>
              Daily Progress
            </Text>
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: "600", marginTop: 4 }}>
              {completedTasks} / {safeTasks.length} completed
            </Text>
          </View>
          <Text style={{ color: theme.text, fontWeight: "700", fontSize: 20, letterSpacing: -0.5 }}>
            {taskProgress}%
          </Text>
        </View>
        <ProgressBar progress={taskProgress} height={4} color={theme.primary} />
      </Card>

      {/* Today's Tasks */}
      <SectionHeader
        title="Tasks"
        count={safeTasks.length}
        actionText="View all"
        onAction={() => router.push("/tasks" as any)}
      />

      {safeTasks.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textMuted, fontSize: 12, textAlign: "center", paddingVertical: 6 }}>
            No tasks scheduled for today.
          </Text>
        </Card>
      ) : (
        safeTasks.slice(0, 5).map((task) => (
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
        title="Habits"
        count={safeHabits.length}
        actionText="Manage"
        onAction={() => router.push("/habits" as any)}
      />

      {safeHabits.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textMuted, fontSize: 12, textAlign: "center", paddingVertical: 6 }}>
            No habits scheduled for today.
          </Text>
        </Card>
      ) : (
        safeHabits.slice(0, 4).map((item) => (
          <Card key={item.habit?._id || item.habit?.id} style={{ marginBottom: 8, paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600" }}>
                  {item.habit?.name || "Habit"}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11, marginTop: 2 }}>
                  Streak: {item.streak || item.habit?.streakCurrent || 0}d
                </Text>
              </View>
              <Button
                title={item.status === "completed" ? "Done" : "Check in"}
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
