import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  AppState,
  AppStateStatus,
  ScrollView,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge, Button, ModalSheet } from "@/components/ui/NativeComponents";
import {
  useActiveFocusSession,
  useStartFocusSession,
  usePauseFocusSession,
  useResumeFocusSession,
  useCompleteFocusSession,
  useInterruptFocusSession,
  useSkipFocusBreak,
} from "@/hooks/useFocus";
import { useTasks } from "@/hooks/useTasks";
import { NotificationService } from "@/services/notifications/notificationService";

export default function FocusScreen() {
  const { theme, isDark } = useTheme();

  const {
    data: activeSession,
    isLoading,
    refetch,
  } = useActiveFocusSession();

  const startMutation = useStartFocusSession();
  const pauseMutation = usePauseFocusSession();
  const resumeMutation = useResumeFocusSession();
  const completeMutation = useCompleteFocusSession();
  const interruptMutation = useInterruptFocusSession();
  const skipMutation = useSkipFocusBreak();

  const { data: tasks = [] } = useTasks({ status: "todo" });

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<number>(25);
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [displaySeconds, setDisplaySeconds] = useState(25 * 60);

  // AppState listener for background resumption and reconciliation
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (nextState === "active") {
        refetch();
      }
    });
    return () => subscription.remove();
  }, [refetch]);

  // Server-Authoritative Countdown derivation
  useEffect(() => {
    if (!activeSession) {
      setDisplaySeconds(selectedDuration * 60);
      return;
    }

    if (activeSession.status === "paused") {
      setDisplaySeconds(activeSession.remainingSeconds || 0);
      return;
    }

    if (activeSession.status === "running" && activeSession.endsAt) {
      const updateTime = () => {
        const now = Date.now();
        const endsAt = new Date(activeSession.endsAt!).getTime();
        const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
        setDisplaySeconds(remaining);

        if (remaining === 0) {
          // Reached completion
          completeMutation.mutate({ id: activeSession._id, completionType: "natural" });
          NotificationService.scheduleFocusComplete(0, activeSession.mode);
        }
      };

      updateTime();
      const interval = setInterval(updateTime, 1000);
      return () => clearInterval(interval);
    }
  }, [activeSession, selectedDuration]);

  const handleStart = async (mode: "focus" | "short_break" | "long_break" = "focus", duration: number = 25) => {
    try {
      await startMutation.mutateAsync({
        mode,
        durationMinutes: duration,
        taskId: selectedTaskId,
      });
      // Schedule background completion notification
      await NotificationService.scheduleFocusComplete(duration * 60, mode);
    } catch (err: any) {
      Alert.alert("Session Error", err.message || "Failed to start session.");
    }
  };

  const handleCompleteEarly = () => {
    if (!activeSession) return;
    Alert.alert("Finish Early", "Record actual productive time and complete session?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Complete Early",
        onPress: () => completeMutation.mutate({ id: activeSession._id, completionType: "early" }),
      },
    ]);
  };

  const handleInterrupt = () => {
    if (!activeSession) return;
    Alert.alert("Interrupt Flow", "Stop the current focus session early?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Interrupt",
        style: "destructive",
        onPress: () => interruptMutation.mutate(activeSession._id),
      },
    ]);
  };

  const mins = Math.floor(displaySeconds / 60);
  const secs = displaySeconds % 60;
  const timeString = `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;

  const isRunning = activeSession?.status === "running";
  const isPaused = activeSession?.status === "paused";
  const mode = activeSession?.mode || "focus";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 20, alignItems: "center", justifyContent: "center", minHeight: "100%" }}
    >
      {/* Session Mode Selector */}
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 24 }}>
        <TouchableOpacity
          onPress={() => {
            setSelectedDuration(25);
            if (!activeSession) handleStart("focus", 25);
          }}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20,
            backgroundColor: mode === "focus" ? theme.primary : theme.inputBackground,
            borderWidth: 1,
            borderColor: mode === "focus" ? theme.primary : theme.border,
          }}
        >
          <Text style={{ color: mode === "focus" ? "#FFF" : theme.textSecondary, fontWeight: "700", fontSize: 12 }}>
            Focus 25m
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setSelectedDuration(5);
            if (!activeSession) handleStart("short_break", 5);
          }}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20,
            backgroundColor: mode === "short_break" ? theme.info : theme.inputBackground,
            borderWidth: 1,
            borderColor: mode === "short_break" ? theme.info : theme.border,
          }}
        >
          <Text style={{ color: mode === "short_break" ? "#FFF" : theme.textSecondary, fontWeight: "700", fontSize: 12 }}>
            Short Break 5m
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setSelectedDuration(15);
            if (!activeSession) handleStart("long_break", 15);
          }}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 20,
            backgroundColor: mode === "long_break" ? theme.warning : theme.inputBackground,
            borderWidth: 1,
            borderColor: mode === "long_break" ? theme.warning : theme.border,
          }}
        >
          <Text style={{ color: mode === "long_break" ? "#FFF" : theme.textSecondary, fontWeight: "700", fontSize: 12 }}>
            Long Break 15m
          </Text>
        </TouchableOpacity>
      </View>

      {/* Circle Timer Dial */}
      <View
        style={{
          width: 250,
          height: 250,
          borderRadius: 125,
          borderWidth: 6,
          borderColor: isRunning
            ? theme.primary
            : isPaused
            ? theme.warning
            : theme.border,
          backgroundColor: theme.card,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: theme.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isRunning ? 0.25 : 0.05,
          shadowRadius: 16,
          elevation: 6,
          marginBottom: 32,
        }}
      >
        <Text style={{ color: theme.text, fontSize: 52, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
          {timeString}
        </Text>
        <Text
          style={{
            color: isRunning ? theme.primary : theme.textSecondary,
            fontSize: 12,
            fontWeight: "700",
            textTransform: "uppercase",
            letterSpacing: 1,
            marginTop: 4,
          }}
        >
          {isRunning ? "Deep Flow Active" : isPaused ? "Paused" : "Ready to Focus"}
        </Text>
      </View>

      {/* Task Linkage Card */}
      <TouchableOpacity
        onPress={() => setTaskModalVisible(true)}
        style={{ width: "100%", maxWidth: 320, marginBottom: 24 }}
      >
        <Card style={{ paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 10, fontWeight: "700", textTransform: "uppercase" }}>
              Linked Deliverable
            </Text>
            <Text style={{ color: theme.text, fontSize: 13, fontWeight: "600", marginTop: 2 }} numberOfLines={1}>
              {activeSession?.taskTitle ||
                tasks.find((t) => t._id === selectedTaskId)?.title ||
                "Select a task to focus on"}
            </Text>
          </View>
          <Feather name="chevron-down" size={16} color={theme.textSecondary} />
        </Card>
      </TouchableOpacity>

      {/* Control Buttons */}
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        {!activeSession || (!isRunning && !isPaused) ? (
          <Button
            title="Start Deep Work"
            onPress={() => handleStart(mode, selectedDuration)}
            loading={startMutation.isPending}
            size="lg"
            style={{ minWidth: 200 }}
          />
        ) : (
          <>
            {isRunning ? (
              <Button
                title="Pause"
                onPress={() => pauseMutation.mutate(activeSession._id)}
                variant="secondary"
                size="md"
              />
            ) : (
              <Button
                title="Resume"
                onPress={() => resumeMutation.mutate(activeSession._id)}
                size="md"
              />
            )}

            <Button
              title="Finish Early"
              onPress={handleCompleteEarly}
              variant="outline"
              size="md"
            />

            <Button
              title="Stop"
              onPress={handleInterrupt}
              variant="destructive"
              size="md"
            />
          </>
        )}
      </View>

      {/* Task Selection Modal */}
      <ModalSheet
        visible={taskModalVisible}
        onClose={() => setTaskModalVisible(false)}
        title="Link Deliverable to Focus"
      >
        {tasks.map((task) => (
          <TouchableOpacity
            key={task._id}
            onPress={() => {
              setSelectedTaskId(task._id);
              setTaskModalVisible(false);
            }}
            style={{
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "600", flex: 1, marginRight: 8 }}>
              {task.title}
            </Text>
            <Badge label={task.priority} variant="primary" />
          </TouchableOpacity>
        ))}
      </ModalSheet>
    </ScrollView>
  );
}
