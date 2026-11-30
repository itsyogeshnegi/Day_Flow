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
import { useEvents, useCreateEvent, useDeleteEvent } from "@/hooks/useCalendar";
import { NotificationService } from "@/services/notifications/notificationService";
import { IEvent } from "@/types";

export default function CalendarScreen() {
  const { theme } = useTheme();

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startHour, setStartHour] = useState("09:00");
  const [endHour, setEndHour] = useState("10:00");
  const [allDay, setAllDay] = useState(false);
  const [reminderOffset, setReminderOffset] = useState("15");

  const {
    data: events = [],
    isLoading,
    refetch,
    isRefetching,
  } = useEvents();

  const createEventMutation = useCreateEvent();
  const deleteEventMutation = useDeleteEvent();

  const handleCreateEvent = async () => {
    if (!title.trim()) {
      Alert.alert("Validation Error", "Event title is required.");
      return;
    }

    try {
      const today = new Date().toISOString().split("T")[0];
      const startAt = new Date(`${today}T${startHour}:00`).toISOString();
      const endAt = new Date(`${today}T${endHour}:00`).toISOString();
      const offsetNum = parseInt(reminderOffset, 10) || 15;

      const created = await createEventMutation.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        startAt,
        endAt,
        allDay,
        reminderOffsetsMinutes: [offsetNum],
      });

      // Schedule native notification
      await NotificationService.scheduleEventReminder(created, offsetNum);

      // Reset
      setTitle("");
      setDescription("");
      setStartHour("09:00");
      setEndHour("10:00");
      setAllDay(false);
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to schedule event.");
    }
  };

  const handleDeleteEvent = (id: string, eventTitle: string) => {
    Alert.alert("Delete Event", `Are you sure you want to remove "${eventTitle}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteEventMutation.mutate(id),
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Calendar View Header */}
      <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: theme.border }}>
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800" }}>
          Schedule & Reviews
        </Text>
        <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
          Synced chronologically with local device reminder alerts
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={theme.primary} />}
      >
        {events.length === 0 ? (
          <EmptyState
            icon="📅"
            title="No Events Scheduled"
            description="Your calendar is open today. Schedule standups, architectural reviews, or sprints!"
            actionTitle="+ Schedule Event"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          events.map((event) => (
            <Card key={event._id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                    {event.title}
                  </Text>
                  {event.description ? (
                    <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 4 }}>
                      {event.description}
                    </Text>
                  ) : null}

                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                    <Badge label={event.allDay ? "All Day" : "Timed Event"} variant="primary" />
                    <Text style={{ color: theme.primary, fontSize: 11, fontWeight: "600" }}>
                      ⏰{" "}
                      {new Date(event.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} –{" "}
                      {new Date(event.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => handleDeleteEvent(event._id, event.title)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={{ padding: 4 }}
                >
                  <Feather name="trash-2" size={16} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </Card>
          ))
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

      {/* Create Event Modal */}
      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Schedule Event"
      >
        <Input
          label="Title *"
          placeholder="e.g. Architecture RFC Review"
          value={title}
          onChangeText={setTitle}
        />

        <Input
          label="Description"
          placeholder="Notes, agenda, link..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={2}
        />

        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Start (HH:MM)"
              placeholder="09:00"
              value={startHour}
              onChangeText={setStartHour}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="End (HH:MM)"
              placeholder="10:00"
              value={endHour}
              onChangeText={setEndHour}
            />
          </View>
        </View>

        <Input
          label="Reminder Offset (Minutes prior)"
          placeholder="15"
          value={reminderOffset}
          onChangeText={setReminderOffset}
          keyboardType="numeric"
        />

        <Button
          title="Save & Schedule Alert"
          onPress={handleCreateEvent}
          loading={createEventMutation.isPending}
          style={{ marginTop: 16 }}
        />
      </ModalSheet>
    </View>
  );
}
