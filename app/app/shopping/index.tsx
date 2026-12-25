import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import {
  enqueueMobileOfflineAction,
  flushMobileOfflineQueue,
  readMobileOfflineQueue,
} from "@/services/offline/offlineQueue";
import { IShoppingList, IShoppingSummary, ShoppingCategory } from "@/types";

const CATEGORIES: Array<{ key: "all" | ShoppingCategory; label: string }> = [
  { key: "all", label: "All" },
  { key: "groceries", label: "Groceries" },
  { key: "medicines", label: "Medicines" },
  { key: "household", label: "Household" },
  { key: "electronics", label: "Electronics" },
  { key: "personal", label: "Personal" },
  { key: "other", label: "Other" },
];

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function ShoppingScreen() {
  const { theme } = useTheme();
  const [lists, setLists] = useState<IShoppingList[]>([]);
  const [summary, setSummary] = useState<IShoppingSummary | null>(null);
  const [category, setCategory] = useState<"all" | ShoppingCategory>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [dateKey, setDateKey] = useState(todayKey());
  const [newCategory, setNewCategory] = useState<ShoppingCategory>("groceries");
  const [draftItems, setDraftItems] = useState<Array<{ name: string; quantity: string }>>([]);
  const [draftItemName, setDraftItemName] = useState("");
  const [draftItemQty, setDraftItemQty] = useState("");

  // Open Detail Modal
  const [openedListId, setOpenedListId] = useState<string | null>(null);
  const [quickItemName, setQuickItemName] = useState("");
  const [quickItemQty, setQuickItemQty] = useState("");

  const openedList = lists.find((l) => l._id === openedListId) || null;

  const loadLists = useCallback(async () => {
    try {
      const synced = await flushMobileOfflineQueue();
      setPendingSyncCount(synced.remaining);
      const res = await ApiClient.get<
        ApiResponse<{ lists: IShoppingList[]; summary: IShoppingSummary }>
      >("/shopping", { category });
      if (res.data) {
        setLists(res.data.lists || []);
        setSummary(res.data.summary || null);
      }
    } catch {
      const q = await readMobileOfflineQueue();
      setPendingSyncCount(q.length);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const handleCreateList = async () => {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter a shopping list name.");
      return;
    }
    const items = [
      ...draftItems,
      ...(draftItemName.trim() ? [{ name: draftItemName.trim(), quantity: draftItemQty.trim() }] : []),
    ].map((i) => ({ name: i.name, quantity: i.quantity, checked: false }));

    try {
      await ApiClient.post("/shopping", {
        title: title.trim(),
        dateKey,
        category: newCategory,
        items,
      });
      setCreateOpen(false);
      setTitle("");
      setDateKey(todayKey());
      setDraftItems([]);
      setDraftItemName("");
      setDraftItemQty("");
      await loadLists();
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Failed to create list.");
    }
  };

  const handleToggleItem = async (listId: string, itemId: string, checked: boolean) => {
    // Optimistic update immediately
    setLists((prev) =>
      prev.map((l) =>
        l._id === listId
          ? { ...l, items: l.items.map((it) => (it._id === itemId ? { ...it, checked } : it)) }
          : l
      )
    );
    try {
      await ApiClient.patch(`/shopping/${listId}`, {
        action: "toggleItem",
        itemId,
        checked,
      });
    } catch {
      await enqueueMobileOfflineAction("shopping:toggleItem", { listId, itemId, checked });
      const q = await readMobileOfflineQueue();
      setPendingSyncCount(q.length);
    }
  };

  const handleAddItem = async () => {
    if (!openedList || !quickItemName.trim()) return;
    const item = { name: quickItemName.trim(), quantity: quickItemQty.trim() };
    setQuickItemName("");
    setQuickItemQty("");
    try {
      await ApiClient.patch(`/shopping/${openedList._id}`, { action: "addItem", item });
      await loadLists();
    } catch {
      await enqueueMobileOfflineAction("shopping:addItem", { listId: openedList._id, ...item });
      const q = await readMobileOfflineQueue();
      setPendingSyncCount(q.length);
      Alert.alert("Saved Offline", "Item queued to sync once back online.");
    }
  };

  const handleDeleteList = (list: IShoppingList) => {
    Alert.alert("Delete List", `Delete "${list.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await ApiClient.delete(`/shopping/${list._id}`);
            setOpenedListId(null);
            await loadLists();
          } catch (err: any) {
            Alert.alert("Error", err?.message || "Delete failed.");
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadLists();
            }}
            tintColor={theme.primary}
          />
        }
      >
        {pendingSyncCount > 0 && (
          <Card style={{ borderColor: theme.warning, paddingVertical: 10 }}>
            <Text style={{ color: theme.warning, fontSize: 12, fontWeight: "600" }}>
              {pendingSyncCount} offline change(s) queued — pull down to sync
            </Text>
          </Card>
        )}

        {/* Header & Create Button */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800" }}>
              Shopping &amp; Groceries
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
              {summary?.checkedItems ?? 0}/{summary?.totalItems ?? 0} items bought · {summary?.totalLists ?? 0} lists
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setCreateOpen(true)}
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
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>New List</Text>
          </TouchableOpacity>
        </View>

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {CATEGORIES.map((cat) => {
              const active = category === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => setCategory(cat.key)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? theme.primary : theme.border,
                    backgroundColor: active ? theme.primary : theme.card,
                  }}
                >
                  <Text
                    style={{
                      color: active ? "#FFFFFF" : theme.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
        ) : lists.length === 0 ? (
          <Card>
            <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 20 }}>
              No shopping lists yet. Tap &ldquo;New List&rdquo; to create one.
            </Text>
          </Card>
        ) : (
          lists.map((list) => {
            const total = list.items.length;
            const done = list.items.filter((i) => i.checked).length;
            return (
              <Card key={list._id} onPress={() => setOpenedListId(list._id)}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>
                      {list.title}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <Text style={{ color: theme.info, fontSize: 12, fontWeight: "600" }}>
                        {list.dateKey}
                      </Text>
                      <Badge label={list.category} variant="primary" />
                    </View>
                  </View>
                  <Text style={{ color: theme.success, fontSize: 12, fontWeight: "700" }}>
                    {done}/{total}
                  </Text>
                </View>

                {list.items.slice(0, 3).map((item) => (
                  <View
                    key={item._id}
                    style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}
                  >
                    <Feather
                      name={item.checked ? "check-square" : "square"}
                      size={16}
                      color={item.checked ? theme.success : theme.textSecondary}
                    />
                    <Text
                      style={{
                        color: item.checked ? theme.textSecondary : theme.text,
                        textDecorationLine: item.checked ? "line-through" : "none",
                        fontSize: 13,
                        flex: 1,
                      }}
                    >
                      {item.name}
                    </Text>
                    {item.quantity ? (
                      <Text style={{ color: theme.textSecondary, fontSize: 11 }}>{item.quantity}</Text>
                    ) : null}
                  </View>
                ))}
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Create List Modal */}
      <Modal visible={createOpen} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: theme.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              maxHeight: "88%",
              borderTopWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800" }}>
                New Shopping List
              </Text>
              <TouchableOpacity onPress={() => setCreateOpen(false)}>
                <Feather name="x" size={22} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 4 }}>List Name *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Weekly Groceries, Pharmacy"
                placeholderTextColor={theme.textMuted}
                style={{
                  backgroundColor: theme.inputBackground,
                  color: theme.text,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 12,
                }}
              />

              <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 4 }}>Date (YYYY-MM-DD)</Text>
              <TextInput
                value={dateKey}
                onChangeText={setDateKey}
                placeholder="2026-12-25"
                placeholderTextColor={theme.textMuted}
                style={{
                  backgroundColor: theme.inputBackground,
                  color: theme.text,
                  borderWidth: 1,
                  borderColor: theme.border,
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 12,
                }}
              />

              <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 6 }}>Category</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                {CATEGORIES.filter((c) => c.key !== "all").map((c) => (
                  <TouchableOpacity
                    key={c.key}
                    onPress={() => setNewCategory(c.key as ShoppingCategory)}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: newCategory === c.key ? theme.primary : theme.border,
                      backgroundColor: newCategory === c.key ? theme.primary : theme.secondary,
                    }}
                  >
                    <Text style={{ color: newCategory === c.key ? "#FFF" : theme.text, fontSize: 11, fontWeight: "600" }}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 6 }}>
                Items ({draftItems.length})
              </Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                <TextInput
                  value={draftItemName}
                  onChangeText={setDraftItemName}
                  placeholder="Item name"
                  placeholderTextColor={theme.textMuted}
                  style={{
                    flex: 1,
                    backgroundColor: theme.inputBackground,
                    color: theme.text,
                    borderWidth: 1,
                    borderColor: theme.border,
                    borderRadius: 10,
                    padding: 10,
                  }}
                />
                <TextInput
                  value={draftItemQty}
                  onChangeText={setDraftItemQty}
                  placeholder="Qty"
                  placeholderTextColor={theme.textMuted}
                  style={{
                    width: 72,
                    backgroundColor: theme.inputBackground,
                    color: theme.text,
                    borderWidth: 1,
                    borderColor: theme.border,
                    borderRadius: 10,
                    padding: 10,
                  }}
                />
                <TouchableOpacity
                  onPress={() => {
                    if (!draftItemName.trim()) return;
                    setDraftItems((p) => [...p, { name: draftItemName.trim(), quantity: draftItemQty.trim() }]);
                    setDraftItemName("");
                    setDraftItemQty("");
                  }}
                  style={{
                    backgroundColor: theme.secondary,
                    borderRadius: 10,
                    paddingHorizontal: 14,
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <Feather name="plus" size={18} color={theme.text} />
                </TouchableOpacity>
              </View>

              {draftItems.map((d, idx) => (
                <View key={idx} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
                  <Text style={{ color: theme.text, fontSize: 13 }}>
                    • {d.name} {d.quantity ? `(${d.quantity})` : ""}
                  </Text>
                  <TouchableOpacity onPress={() => setDraftItems((p) => p.filter((_, i) => i !== idx))}>
                    <Feather name="trash-2" size={15} color={theme.urgent} />
                  </TouchableOpacity>
                </View>
              ))}

              <TouchableOpacity
                onPress={() => void handleCreateList()}
                style={{
                  backgroundColor: theme.primary,
                  paddingVertical: 13,
                  borderRadius: 999,
                  alignItems: "center",
                  marginTop: 16,
                }}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                  Create Shopping List
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Open List Detail Modal */}
      <Modal visible={!!openedList} animationType="slide" transparent>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: theme.card,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              maxHeight: "88%",
              borderTopWidth: 1,
              borderColor: theme.border,
            }}
          >
            {openedList && (
              <>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800" }}>
                      {openedList.title}
                    </Text>
                    <Text style={{ color: theme.info, fontSize: 12, marginTop: 2 }}>
                      {openedList.dateKey} · {openedList.category}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setOpenedListId(null)}>
                    <Feather name="x" size={22} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
                  <TextInput
                    value={quickItemName}
                    onChangeText={setQuickItemName}
                    placeholder="Add item..."
                    placeholderTextColor={theme.textMuted}
                    style={{
                      flex: 1,
                      backgroundColor: theme.inputBackground,
                      color: theme.text,
                      borderWidth: 1,
                      borderColor: theme.border,
                      borderRadius: 10,
                      padding: 10,
                    }}
                  />
                  <TextInput
                    value={quickItemQty}
                    onChangeText={setQuickItemQty}
                    placeholder="Qty"
                    placeholderTextColor={theme.textMuted}
                    style={{
                      width: 68,
                      backgroundColor: theme.inputBackground,
                      color: theme.text,
                      borderWidth: 1,
                      borderColor: theme.border,
                      borderRadius: 10,
                      padding: 10,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => void handleAddItem()}
                    style={{
                      backgroundColor: theme.primary,
                      borderRadius: 10,
                      paddingHorizontal: 14,
                      justifyContent: "center",
                    }}
                  >
                    <Feather name="plus" size={18} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ maxHeight: 340 }}>
                  {openedList.items.map((item) => (
                    <TouchableOpacity
                      key={item._id}
                      onPress={() => void handleToggleItem(openedList._id, item._id, !item.checked)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        paddingVertical: 11,
                        borderBottomWidth: 1,
                        borderColor: theme.borderSubtle,
                      }}
                    >
                      <Feather
                        name={item.checked ? "check-square" : "square"}
                        size={19}
                        color={item.checked ? theme.success : theme.textSecondary}
                      />
                      <Text
                        style={{
                          flex: 1,
                          fontSize: 14,
                          color: item.checked ? theme.textSecondary : theme.text,
                          textDecorationLine: item.checked ? "line-through" : "none",
                        }}
                      >
                        {item.name}
                      </Text>
                      {item.quantity ? (
                        <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{item.quantity}</Text>
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 14 }}>
                  <TouchableOpacity onPress={() => handleDeleteList(openedList)}>
                    <Text style={{ color: theme.urgent, fontWeight: "700", fontSize: 13 }}>
                      Delete List
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setOpenedListId(null)}>
                    <Text style={{ color: theme.primary, fontWeight: "700", fontSize: 13 }}>
                      Done
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
