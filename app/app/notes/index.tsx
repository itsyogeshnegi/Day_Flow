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
  SearchBar,
  ModalSheet,
  EmptyState,
} from "@/components/ui/NativeComponents";
import {
  useNotes,
  useCreateNote,
  useDeleteNote,
  useToggleNotePin,
  useToggleNoteBookmark,
  useInterviewQuestions,
  useCreateInterviewQuestion,
  useReviewInterviewQuestion,
  useRevisionSummary,
} from "@/hooks/useNotes";

type ActiveTab = "notes" | "questions" | "revisions";

const CATEGORIES = [
  "all",
  "system_design",
  "dsa",
  "react",
  "nextjs",
  "typescript",
  "nodejs",
  "mongodb",
  "database_design",
];

export default function NotesScreen() {
  const { theme, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<ActiveTab>("notes");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [questionModalVisible, setQuestionModalVisible] = useState(false);

  // Note Form
  const [noteTitle, setNoteTitle] = useState("");
  const [noteCategory, setNoteCategory] = useState("system_design");
  const [noteContent, setNoteContent] = useState("");

  // Question Form
  const [qTitle, setQTitle] = useState("");
  const [qTech, setQTech] = useState("React");
  const [qPrompt, setQPrompt] = useState("");
  const [qAnswer, setQAnswer] = useState("");
  const [qCode, setQCode] = useState("");
  const [qDifficulty, setQDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");

  // Revealed Question Answers map
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});

  const {
    data: notes = [],
    isLoading: notesLoading,
    refetch: refetchNotes,
    isRefetching: isRefetchingNotes,
  } = useNotes({
    category: selectedCategory === "all" ? undefined : selectedCategory,
    search: search.trim() || undefined,
  });

  const {
    data: questions = [],
    refetch: refetchQuestions,
    isRefetching: isRefetchingQuestions,
  } = useInterviewQuestions({
    search: search.trim() || undefined,
  });

  const {
    data: revisionSummary,
    refetch: refetchRevisions,
  } = useRevisionSummary();

  const createNoteMutation = useCreateNote();
  const deleteNoteMutation = useDeleteNote();
  const pinNoteMutation = useToggleNotePin();
  const bookmarkNoteMutation = useToggleNoteBookmark();

  const createQuestionMutation = useCreateInterviewQuestion();
  const reviewQuestionMutation = useReviewInterviewQuestion();

  const toggleReveal = (id: string) => {
    setRevealedQuestions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateNote = async () => {
    if (!noteTitle.trim()) {
      Alert.alert("Validation Error", "Note title is required.");
      return;
    }

    try {
      await createNoteMutation.mutateAsync({
        title: noteTitle.trim(),
        category: noteCategory,
        contentMarkdown: noteContent.trim(),
      });
      setNoteTitle("");
      setNoteContent("");
      setNoteModalVisible(false);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to create note.");
    }
  };

  const handleCreateQuestion = async () => {
    if (!qTitle.trim() || !qPrompt.trim() || !qAnswer.trim()) {
      Alert.alert("Validation Error", "Title, question prompt and answer are required.");
      return;
    }

    try {
      await createQuestionMutation.mutateAsync({
        title: qTitle.trim(),
        question: qPrompt.trim(),
        answerMarkdown: qAnswer.trim(),
        technology: qTech.trim(),
        difficulty: qDifficulty,
        codeExample: qCode.trim() || undefined,
      });
      setQTitle("");
      setQPrompt("");
      setQAnswer("");
      setQCode("");
      setQuestionModalVisible(false);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to create question.");
    }
  };

  const onRefresh = async () => {
    await Promise.all([refetchNotes(), refetchQuestions(), refetchRevisions()]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* Top Segmented Controls */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, borderBottomWidth: 1, borderBottomColor: theme.border }}>
        <View style={{ flexDirection: "row", backgroundColor: theme.inputBackground, borderRadius: 12, padding: 3, marginBottom: 12 }}>
          {(["notes", "questions", "revisions"] as ActiveTab[]).map((tab) => {
            const isSelected = activeTab === tab;
            const labels = {
              notes: "Technical Notes",
              questions: "Question Bank",
              revisions: `Revisions (${revisionSummary?.dueForRevision ?? 0})`,
            };
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  paddingVertical: 7,
                  borderRadius: 10,
                  alignItems: "center",
                  backgroundColor: isSelected ? theme.card : "transparent",
                }}
              >
                <Text
                  style={{
                    color: isSelected ? theme.primary : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {labels[tab]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SearchBar
          placeholder="Search technical notes or questions..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch("")}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }}
        refreshControl={<RefreshControl refreshing={isRefetchingNotes || isRefetchingQuestions} onRefresh={onRefresh} tintColor={theme.primary} />}
      >
        {/* TAB 1: TECHNICAL NOTES */}
        {activeTab === "notes" && (
          <>
            {notes.length === 0 ? (
              <EmptyState
                icon="📝"
                title="No Notes Found"
                description="Document system design architectures, cheatsheets, and concepts!"
                actionTitle="+ Create Note"
                onAction={() => setNoteModalVisible(true)}
              />
            ) : (
              notes.map((note) => (
                <Card key={note._id} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <Badge label={note.category.replace(/_/g, " ")} variant="primary" />
                        {note.isPinned && <Badge label="Pinned 📌" variant="warning" />}
                        {note.isBookmarked && <Badge label="★ Bookmark" variant="outline" />}
                      </View>
                      <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                        {note.title}
                      </Text>
                    </View>

                    <View style={{ flexDirection: "row", gap: 10 }}>
                      <TouchableOpacity onPress={() => pinNoteMutation.mutate(note._id)}>
                        <Feather
                          name="bookmark"
                          size={16}
                          color={note.isPinned ? theme.warning : theme.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteNoteMutation.mutate(note._id)}>
                        <Feather name="trash-2" size={16} color={theme.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 12,
                      marginTop: 8,
                      lineHeight: 18,
                    }}
                    numberOfLines={4}
                  >
                    {note.contentMarkdown}
                  </Text>
                </Card>
              ))
            )}
          </>
        )}

        {/* TAB 2: QUESTION BANK */}
        {activeTab === "questions" && (
          <>
            {questions.length === 0 ? (
              <EmptyState
                icon="🎯"
                title="Question Bank Empty"
                description="Add high-frequency frontend and full-stack interview questions!"
                actionTitle="+ Add Question"
                onAction={() => setQuestionModalVisible(true)}
              />
            ) : (
              questions.map((q) => {
                const isRevealed = !!revealedQuestions[q._id];
                return (
                  <Card key={q._id} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
                      <Badge label={q.technology} variant="primary" />
                      <Badge
                        label={q.difficulty}
                        variant={
                          q.difficulty === "advanced"
                            ? "urgent"
                            : q.difficulty === "intermediate"
                            ? "warning"
                            : "default"
                        }
                      />
                      <Badge label={q.reviewStatus.replace(/_/g, " ")} variant="outline" />
                    </View>

                    <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
                      {q.title}
                    </Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4, lineHeight: 18 }}>
                      {q.question}
                    </Text>

                    {/* Answer Reveal Section */}
                    {isRevealed && (
                      <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.borderSubtle }}>
                        <Text style={{ color: theme.text, fontSize: 12, lineHeight: 18 }}>
                          {q.answerMarkdown}
                        </Text>
                        {q.codeExample ? (
                          <View
                            style={{
                              backgroundColor: isDark ? "#0A0F1D" : "#F1F5F9",
                              padding: 10,
                              borderRadius: 8,
                              marginTop: 8,
                            }}
                          >
                            <Text style={{ color: theme.primary, fontSize: 11, fontFamily: "monospace" }}>
                              {q.codeExample}
                            </Text>
                          </View>
                        ) : null}

                        {/* Spaced Repetition Rating Buttons */}
                        <View style={{ flexDirection: "row", gap: 6, marginTop: 12 }}>
                          <Button
                            title="Needs Revision"
                            variant="destructive"
                            size="sm"
                            style={{ flex: 1 }}
                            onPress={() =>
                              reviewQuestionMutation.mutate({ id: q._id, status: "needs_revision" })
                            }
                          />
                          <Button
                            title="Learning"
                            variant="secondary"
                            size="sm"
                            style={{ flex: 1 }}
                            onPress={() =>
                              reviewQuestionMutation.mutate({ id: q._id, status: "learning" })
                            }
                          />
                          <Button
                            title="Mastered ✓"
                            variant="primary"
                            size="sm"
                            style={{ flex: 1 }}
                            onPress={() =>
                              reviewQuestionMutation.mutate({ id: q._id, status: "mastered" })
                            }
                          />
                        </View>
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => toggleReveal(q._id)}
                      style={{ marginTop: 10, alignSelf: "flex-start" }}
                    >
                      <Text style={{ color: theme.primary, fontSize: 12, fontWeight: "700" }}>
                        {isRevealed ? "Hide Solution ▲" : "Reveal Answer & Code ▼"}
                      </Text>
                    </TouchableOpacity>
                  </Card>
                );
              })
            )}
          </>
        )}

        {/* TAB 3: REVISION CENTER */}
        {activeTab === "revisions" && (
          <View style={{ gap: 12 }}>
            <Card style={{ backgroundColor: isDark ? "#0E182A" : "#EEF2FF" }}>
              <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
                Spaced Repetition Algorithm
              </Text>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800", marginTop: 2 }}>
                {revisionSummary?.dueForRevision ?? 0} Concepts Due for Review
              </Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 4 }}>
                Mastered: {revisionSummary?.masteredCount ?? 0} • Learning: {revisionSummary?.learningCount ?? 0} • Needs Revision: {revisionSummary?.needsRevisionCount ?? 0}
              </Text>
            </Card>

            <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
              Interview Mastery Pipeline
            </Text>
            {questions
              .filter((q) => q.reviewStatus !== "mastered")
              .slice(0, 5)
              .map((q) => (
                <Card key={q._id}>
                  <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
                    {q.title}
                  </Text>
                  <Text style={{ color: theme.urgent, fontSize: 11, marginTop: 4, fontWeight: "600" }}>
                    Status: {q.reviewStatus.replace(/_/g, " ")}
                  </Text>
                </Card>
              ))}
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={() =>
          activeTab === "questions"
            ? setQuestionModalVisible(true)
            : setNoteModalVisible(true)
        }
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

      {/* Create Note Modal */}
      <ModalSheet
        visible={noteModalVisible}
        onClose={() => setNoteModalVisible(false)}
        title="Create Technical Note"
      >
        <Input
          label="Title *"
          placeholder="e.g. Distributed Consensus & Raft"
          value={noteTitle}
          onChangeText={setNoteTitle}
        />

        <Input
          label="Category"
          placeholder="e.g. system_design, react, dsa"
          value={noteCategory}
          onChangeText={setNoteCategory}
        />

        <Input
          label="Markdown Content"
          placeholder="Enter concept notes, code patterns..."
          value={noteContent}
          onChangeText={setNoteContent}
          multiline
          numberOfLines={6}
        />

        <Button
          title="Save Technical Note"
          onPress={handleCreateNote}
          loading={createNoteMutation.isPending}
          style={{ marginTop: 14 }}
        />
      </ModalSheet>

      {/* Create Question Modal */}
      <ModalSheet
        visible={questionModalVisible}
        onClose={() => setQuestionModalVisible(false)}
        title="Add Interview Question"
      >
        <Input
          label="Title *"
          placeholder="e.g. React Fiber Reconciler Mechanics"
          value={qTitle}
          onChangeText={setQTitle}
        />

        <Input
          label="Technology *"
          placeholder="e.g. React, Node.js, Go"
          value={qTech}
          onChangeText={setQTech}
        />

        <Input
          label="Question Prompt *"
          placeholder="Explain how React Fiber achieves concurrent mode..."
          value={qPrompt}
          onChangeText={setQPrompt}
          multiline
          numberOfLines={3}
        />

        <Input
          label="Answer Explanation *"
          placeholder="Detailed architectural solution..."
          value={qAnswer}
          onChangeText={setQAnswer}
          multiline
          numberOfLines={5}
        />

        <Input
          label="Code Example (Optional)"
          placeholder="Code snippet illustration..."
          value={qCode}
          onChangeText={setQCode}
          multiline
          numberOfLines={4}
        />

        <Button
          title="Save Interview Question"
          onPress={handleCreateQuestion}
          loading={createQuestionMutation.isPending}
          style={{ marginTop: 14 }}
        />
      </ModalSheet>
    </View>
  );
}
