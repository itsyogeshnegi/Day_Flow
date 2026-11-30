import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import {
  Card,
  Badge,
  Button,
  Input,
  SearchBar,
  Checkbox,
  ModalSheet,
  EmptyState,
} from "@/components/ui/NativeComponents";
import {
  useTasks,
  useCreateTask,
  useToggleTaskComplete,
  useDeleteTask,
  useToggleSubtask,
} from "@/hooks/useTasks";
import { ITask, TaskPriority, TaskCategory } from "@/types";

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
];

const PRIORITIES: TaskPriority[] = ["urgent", "high", "medium", "low"];
const CATEGORIES: TaskCategory[] = ["work", "personal", "study", "health", "finance", "other"];

export default function TasksScreen() {
  const { theme } = useTheme();

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedPriority, setSelectedPriority] = useState<string>("");
  const [modalVisible, setModalVisible] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [category, setCategory] = useState<TaskCategory>("work");
  const [dueDateKey, setDueDateKey] = useState("");
  const [subtaskInput, setSubtaskInput] = useState("");
  const [subtasks, setSubtasks] = useState<{ title: string }[]>([]);

  const {
    data: tasks = [],
    isLoading,
    refetch,
    isRefetching,
  } = useTasks({
    status: activeTab === "all" ? undefined : activeTab,
    priority: selectedPriority || undefined,
    search: search.trim() || undefined,
  });

  const createTaskMutation = useCreateTask();
  const toggleTaskMutation = useToggleTaskComplete();
  const deleteTaskMutation = useDeleteTask();
  const toggleSubtaskMutation = useToggleSubtask();

  const handleCreateTask = async () => {
    if (!title.trim()) {
      Alert.alert("Validation Error", "Task title is required.");
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        category,
        dueDateKey: dueDateKey.trim() || null,
        subtasks: subtasks.length > 0 ? subtasks : undefined,
      });

      // Reset form
      setTitle("");
      setDescription("");
      setPriority("medium");
      setCategory("work");
      setDueDateKey("");
      setSubtasks([]);
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to create task.");
    }
  };

  const handleAddSubtask = () => {
    if (!subtaskInput.trim()) return;
    setSubtasks((prev) => [...prev, { title: subtaskInput.trim() }]);
    setSubtaskInput("");
  };

  const handleDeleteTask = (id: string, taskTitle: string) => {
    Alert.alert("Delete Deliverable", `Are you sure you want to delete "${taskTitle}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTaskMutation.mutate(id),
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Top Search & Filter Bar */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, borderBottomWidth: 1, borderBottomColor: theme.border }}>
        <SearchBar
          placeholder="Search deliverables..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch("")}
        />

        {/* Status Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 10 }}>
          {FILTER_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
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
                    color: isSelected ? theme.primaryForeground : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Task List */}
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={theme.primary} />}
      >
        {tasks.length === 0 ? (
          <EmptyState
            icon="📋"
            title="No Tasks Found"
            description="You don't have any deliverables matching the current filter. Create a new task to stay organized!"
            actionTitle="+ Create Task"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          tasks.map((task) => (
            <Card key={task._id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <View style={{ marginTop: 2 }}>
                  <Checkbox
                    checked={task.status === "completed"}
                    onToggle={() =>
                      toggleTaskMutation.mutate({
                        id: task._id,
                        isCompleted: task.status === "completed",
                      })
                    }
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: task.status === "completed" ? theme.textMuted : theme.text,
                      fontSize: 15,
                      fontWeight: "700",
                      textDecorationLine: task.status === "completed" ? "line-through" : "none",
                    }}
                  >
                    {task.title}
                  </Text>

                  {task.description ? (
                    <Text
                      style={{
                        color: theme.textSecondary,
                        fontSize: 12,
                        marginTop: 3,
                        lineHeight: 16,
                      }}
                    >
                      {task.description}
                    </Text>
                  ) : null}

                  {/* Badges Row */}
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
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
                    <Badge label={task.category} variant="outline" />
                    {task.dueDateKey && (
                      <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                        📅 {task.dueDateKey}
                      </Text>
                    )}
                  </View>

                  {/* Subtasks */}
                  {task.subtasks && task.subtasks.length > 0 && (
                    <View style={{ marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.borderSubtle }}>
                      {task.subtasks.map((st) => (
                        <TouchableOpacity
                          key={st._id}
                          onPress={() =>
                            toggleSubtaskMutation.mutate({
                              taskId: task._id,
                              subtaskId: st._id,
                              isCompleted: !st.isCompleted,
                            })
                          }
                          style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 3 }}
                        >
                          <Text style={{ color: st.isCompleted ? theme.success : theme.textSecondary, fontSize: 12 }}>
                            {st.isCompleted ? "☑" : "☐"}
                          </Text>
                          <Text
                            style={{
                              color: st.isCompleted ? theme.textMuted : theme.text,
                              fontSize: 12,
                              textDecorationLine: st.isCompleted ? "line-through" : "none",
                            }}
                          >
                            {st.title}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* Delete Button */}
                <TouchableOpacity
                  onPress={() => handleDeleteTask(task._id, task.title)}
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

      {/* Floating Action Button (FAB) */}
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

      {/* Create Task Modal */}
      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title="Create Deliverable"
      >
        <Input
          label="Title *"
          placeholder="e.g. Implement OAuth Flow"
          value={title}
          onChangeText={setTitle}
        />

        <Input
          label="Description"
          placeholder="Add implementation details..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        {/* Priority Picker */}
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
          Priority
        </Text>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: 14 }}>
          {PRIORITIES.map((p) => {
            const isSelected = priority === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setPriority(p)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: "center",
                  backgroundColor: isSelected ? theme.primary : theme.inputBackground,
                  borderWidth: 1,
                  borderColor: isSelected ? theme.primary : theme.border,
                }}
              >
                <Text
                  style={{
                    color: isSelected ? "#FFF" : theme.textSecondary,
                    fontSize: 11,
                    fontWeight: "700",
                    textTransform: "uppercase",
                  }}
                >
                  {p}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Category Picker */}
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
          Category
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 14 }}>
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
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
                    textTransform: "capitalize",
                  }}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Input
          label="Due Date (YYYY-MM-DD)"
          placeholder="e.g. 2026-12-01"
          value={dueDateKey}
          onChangeText={setDueDateKey}
        />

        {/* Subtasks Addition */}
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
          Subtasks ({subtasks.length})
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
          <View style={{ flex: 1 }}>
            <Input
              placeholder="Add subtask title..."
              value={subtaskInput}
              onChangeText={setSubtaskInput}
              style={{ marginBottom: 0 }}
            />
          </View>
          <Button title="Add" onPress={handleAddSubtask} size="sm" variant="secondary" />
        </View>

        {subtasks.map((st, i) => (
          <View
            key={i}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 6,
              borderBottomWidth: 1,
              borderBottomColor: theme.borderSubtle,
            }}
          >
            <Text style={{ color: theme.text, fontSize: 12 }}>• {st.title}</Text>
            <TouchableOpacity onPress={() => setSubtasks(subtasks.filter((_, idx) => idx !== i))}>
              <Text style={{ color: theme.urgent, fontSize: 12 }}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}

        <Button
          title="Save Deliverable"
          onPress={handleCreateTask}
          loading={createTaskMutation.isPending}
          style={{ marginTop: 20 }}
        />
      </ModalSheet>
    </View>
  );
}
