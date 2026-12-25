import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Linking,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import { IWish, IWishSummary, WishType } from "@/types";

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith("https://") || url.startsWith("http://");
}

export default function WishlistScreen() {
  const { theme } = useTheme();
  const [wishes, setWishes] = useState<IWish[]>([]);
  const [summary, setSummary] = useState<IWishSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [wishType, setWishType] = useState<WishType>("big");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [startedDateKey, setStartedDateKey] = useState(todayKey());

  const loadWishes = useCallback(async () => {
    try {
      const res = await ApiClient.get<
        ApiResponse<{ wishes: IWish[]; summary: IWishSummary }>
      >("/wishlist");
      if (res.data) {
        setWishes(res.data.wishes || []);
        setSummary(res.data.summary || null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadWishes();
  }, [loadWishes]);

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter your wish title.");
      return;
    }
    if (url.trim() && !isSafeUrl(url.trim())) {
      Alert.alert("Invalid URL", "URL must start with https:// or http://");
      return;
    }
    try {
      await ApiClient.post("/wishlist", {
        title: title.trim(),
        type: wishType,
        description: description.trim(),
        url: url.trim(),
        startedDateKey,
      });
      setModalOpen(false);
      setTitle("");
      setDescription("");
      setUrl("");
      setStartedDateKey(todayKey());
      await loadWishes();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to save wish.");
    }
  };

  const handleToggleAchieved = async (wish: IWish) => {
    const nextStatus = wish.status === "achieved" ? "dreaming" : "achieved";
    try {
      await ApiClient.patch(`/wishlist/${wish._id}`, { status: nextStatus });
      await loadWishes();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Update failed.");
    }
  };

  const bigWishes = wishes.filter((w) => w.type === "big");
  const smallWishes = wishes.filter((w) => w.type === "small");

  const renderSection = (label: string, items: IWish[], accent: string) => (
    <View style={{ marginBottom: 18 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <Text style={{ color: accent, fontSize: 16, fontWeight: "800" }}>
          {label} ({items.length})
        </Text>
      </View>
      {items.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center", paddingVertical: 10 }}>
            No {label.toLowerCase()} added yet.
          </Text>
        </Card>
      ) : (
        items.map((w) => {
          const achieved = w.status === "achieved";
          return (
            <Card key={w._id}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                <TouchableOpacity onPress={() => void handleToggleAchieved(w)}>
                  <Feather
                    name={achieved ? "check-square" : "square"}
                    size={19}
                    color={achieved ? theme.success : accent}
                  />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: achieved ? theme.textSecondary : theme.text,
                      textDecorationLine: achieved ? "line-through" : "none",
                      fontSize: 15,
                      fontWeight: "700",
                    }}
                  >
                    {w.title}
                  </Text>
                  {w.description ? (
                    <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 4 }}>
                      {w.description}
                    </Text>
                  ) : null}
                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                      Started {w.startedDateKey}
                    </Text>
                    <Badge label={w.status} variant={achieved ? "success" : "default"} />
                    {isSafeUrl(w.url) && (
                      <TouchableOpacity onPress={() => void Linking.openURL(w.url!)}>
                        <Text style={{ color: theme.info, fontSize: 11, fontWeight: "700" }}>
                          Open Link
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            </Card>
          );
        })
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadWishes();
            }}
            tintColor={theme.primary}
          />
        }
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <View>
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800" }}>Wish List</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
              {summary?.bigWishes ?? 0} Big · {summary?.smallWishes ?? 0} Small · {summary?.achievedWishes ?? 0} Achieved
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalOpen(true)}
            style={{
              backgroundColor: theme.primary,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 999,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>Add Wish</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {renderSection("Big Wishes", bigWishes, theme.warning)}
            {renderSection("Small Wishes", smallWishes, theme.info)}
          </>
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: theme.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              borderTopWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800" }}>Add Wish</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Feather name="x" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              {(["big", "small"] as WishType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setWishType(t)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: wishType === t ? theme.primary : theme.border,
                    backgroundColor: wishType === t ? theme.primary : theme.secondary,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: wishType === t ? "#FFF" : theme.text, fontWeight: "700", fontSize: 13 }}>
                    {t === "big" ? "Big Wish" : "Small Wish"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Wish title *"
              placeholderTextColor={theme.textMuted}
              style={{
                backgroundColor: theme.inputBackground,
                color: theme.text,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 10,
                padding: 12,
                marginBottom: 10,
              }}
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Description"
              placeholderTextColor={theme.textMuted}
              multiline
              style={{
                backgroundColor: theme.inputBackground,
                color: theme.text,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 10,
                padding: 12,
                marginBottom: 10,
                minHeight: 70,
              }}
            />
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="URL (https://...)"
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              style={{
                backgroundColor: theme.inputBackground,
                color: theme.text,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 10,
                padding: 12,
                marginBottom: 10,
              }}
            />
            <TextInput
              value={startedDateKey}
              onChangeText={setStartedDateKey}
              placeholder="When started (YYYY-MM-DD)"
              placeholderTextColor={theme.textMuted}
              style={{
                backgroundColor: theme.inputBackground,
                color: theme.text,
                borderWidth: 1,
                borderColor: theme.border,
                borderRadius: 10,
                padding: 12,
                marginBottom: 14,
              }}
            />

            <TouchableOpacity
              onPress={() => void handleCreate()}
              style={{
                backgroundColor: theme.primary,
                paddingVertical: 13,
                borderRadius: 999,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>Save Wish</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
