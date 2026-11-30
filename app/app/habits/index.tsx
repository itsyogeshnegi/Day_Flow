import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import {
  Card,
  Badge,
  Button,
  Input,
  ModalSheet,
  EmptyState,
} from "@/components/ui/NativeComponents";
import {
  useHabits,
  useTodayHabits,
  useCreateHabit,
  useCheckInHabit,
  useUndoHabitCheckIn,
  useDeleteHabit,
} from "@/hooks/useHabits";
import { NotificationService } from "@/services/notifications/notificationService";
import { HabitFrequency } from "@/types";

const FREQUENCIES: { id: HabitFrequency; label: string }[] = [
  { id: "daily", label: "Every Day" },
  { id: "weekdays", label: "Weekdays (Mon-Fri)" },
  { id: "weekends", label: "Weekends (Sat-Sun)" },
];

export default function HabitsScreen() {
  const { theme } = useTheme();

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<HabitFrequency>("daily");
  const [reminderTime, setReminderTime] = useState("08:00");

  const {
    data: habits = [],
    isLoading: habitsLoading,
    refetch: refetchHabits,
    isRefetching,
  } = useHabits();

  const {
    data: todayHabits = [],
    refetch: refetchToday,
  } = useTodayHabits();

  const createHabitMutation = useCreateHabit();
  const checkInMutation = useCheckInHabit();
  const undoMutation = useUndoHabitCheckIn();
  const deleteMutation = useDeleteHabit();

  const todayDateKey = new Date().toISOString().split("T")[0];

  const handleCreateHabit = async () => {
    if (!name.trim()) {
      Alert.alert("Validation Error", "Habit name is required.");
      return;
    }

    try {
      const created = await createHabitMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        frequency,
        reminderTimeLocal: reminderTime.trim() || null,
      });

      // Schedule daily notification
      if (created.reminderTimeLocal) {
        await NotificationService.scheduleHabitReminder(created);
      }

      setName("");
      setDescription("");
      setFrequency("daily");
      setReminderTime("08:00");
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to create habit.");
    }
  };

  const handleDeleteHabit = (id: string, habitName: string) => {
    Alert.alert("Delete Habit", `Are you sure you want to delete "${habitName}"? Streak history will be permanently removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMutation.mutate(id),
      },
    ]);
  };

  const onRefresh = async () => {
    await Promise.all([refetchHabits(), refetchToday()]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800", marginBottom: 14 }}>
          Active Compounding Routines
        </Text>

        {habits.length === 0 ? (
          <EmptyState
            icon="⚡"
            title="No Habits Yet"
            description="Compound small daily habits into massive long-term results. Add your first routine!"
            actionTitle="+ Create Habit"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          habits.map((habit) => {
            const todayItem = todayHabits.find((th) => th.habit._id === habit._id);
            const isCompletedToday = todayItem?.status === "completed";
            const isSkippedToday = todayItem?.status === "skipped";

            return (
              <Card key={habit._id} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>
                      {habit.name}
                    </Text>
                    {habit.description ? (
                      <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
                        {habit.description}
                      </Text>
                    ) : null}

                    {/* Streaks & Info Row */}
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 }}>
                      <Text style={{ color: theme.urgent, fontSize: 12, fontWeight: "800" }}>
                        🔥 {habit.streakCurrent || 0}d current
                      </Text>
                      <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                        🏆 Best: {habit.streakBest || 0}d
                      </Text>
                      <Badge label={habit.frequency} variant="outline" />
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleDeleteHabit(habit._id, habit.name)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={16} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                {/* Check-in Action Buttons */}
                <View style={{ flexDirection: "row", gap: 8, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.borderSubtle }}>
                  {isCompletedToday ? (
                    <Button
                      title="Completed Today ✓"
                      variant="primary"
                      size="sm"
                      style={{ flex: 1 }}
                      onPress={() =>
                        undoMutation.mutate({ habitId: habit._id, dateKey: todayDateKey })
                      }
                    />
                  ) : isSkippedToday ? (
                    <Button
                      title="Skipped Today"
                      variant="outline"
                      size="sm"
                      style={{ flex: 1 }}
                      onPress={() =>
                        undoMutation.mutate({ habitId: habit._id, dateKey: todayDateKey })
                      }
                    />
                  ) : (
                    <>
                      <Button
                        title="Check-in Complete"
                        variant="primary"
                        size="sm"
                        style={{ flex: 2 }}
                        onPress={() =>
                          checkInMutation.mutate({
                            habitId: habit._id,
                            dateKey: todayDateKey,
                            status: "completed",
                          })
                        }
                      />
                      <Button
                        title="Skip"
                        variant="secondary"
                        size="sm"
                        style={{ flex: 1 }}
                        onPress={() =>
                          checkInMutation.mutate({
                            habitId: habit._id,
                            dateKey: todayDateKey,
                            status: "skipped",
                          })
                        }
                      />
                    </>
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        activeOpacity={0.85}
        style={{
          position: "absolute",
          bottom: 24,
          right: 20,
          backgroundColor: theme.primary,
          width: 54,
          height: 54,
          borderRadius: 27,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
          elevation: 6,
        }}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </TouchableOpacity>

      {/* Create Habit Modal */}
      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Create Habit Discipline"
      >
        <Input
          label="Habit Name *"
          placeholder="e.g. Read 1 System Design Paper"
          value={name}
          onChangeText={setName}
        />

        <Input
          label="Description / Motivation"
          placeholder="Why does this habit matter?"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
        />

        {/* Frequency Picker */}
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
          Cadence
        </Text>
        <View style={{ gap: 6, marginBottom: 14 }}>
          {FREQUENCIES.map((freq) => {
            const isSelected = frequency === freq.id;
            return (
              <TouchableOpacity
                key={freq.id}
                onPress={() => setFrequency(freq.id)}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 12,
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
                    fontWeight: "600",
                  }}
                >
                  {freq.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input
          label="Daily Reminder Time (HH:MM)"
          placeholder="08:00"
          value={reminderTime}
          onChangeText={setReminderTime}
        />

        <Button
          title="Save Habit"
          onPress={handleCreateHabit}
          loading={createHabitMutation.isPending}
          style={{ marginTop: 16 }}
        />
      </ModalSheet>
    </View>
  );
}
