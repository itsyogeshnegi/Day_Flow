import React, { useState, useCallback, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import { ISubscription } from "@/types";

export default function SubscriptionsScreen() {
  const { theme } = useTheme();
  const [subscriptions, setSubscriptions] = useState<ISubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await ApiClient.get<ApiResponse<ISubscription[] | { subscriptions: ISubscription[] }>>(
        "/subscriptions"
      );
      if (Array.isArray(res.data)) {
        setSubscriptions(res.data);
      } else if (res.data && Array.isArray((res.data as any).subscriptions)) {
        setSubscriptions((res.data as any).subscriptions);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void loadData();
          }}
          tintColor={theme.primary}
        />
      }
    >
      <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800", marginBottom: 14 }}>
        Subscriptions &amp; EMIs
      </Text>

      {loading ? (
        <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
      ) : subscriptions.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 16 }}>
            No subscriptions or EMIs tracked yet.
          </Text>
        </Card>
      ) : (
        subscriptions.map((sub) => (
          <Card key={sub._id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>{sub.name}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                  <Badge label={sub.kind.toUpperCase()} variant={sub.kind === "emi" ? "warning" : "primary"} />
                  <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                    Due {sub.nextBillingDateKey}
                  </Text>
                </View>
              </View>
              <Text style={{ color: theme.text, fontSize: 15, fontWeight: "800" }}>
                {sub.currency === "USD" ? "$" : "₹"}{sub.amount.toLocaleString()}
              </Text>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}
