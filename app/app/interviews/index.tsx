import React, { useState, useCallback, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import { IInterview } from "@/types";

export default function InterviewsScreen() {
  const { theme } = useTheme();
  const [interviews, setInterviews] = useState<IInterview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await ApiClient.get<ApiResponse<{ interviews: IInterview[] }>>("/interviews");
      if (res.data) setInterviews(res.data.interviews || []);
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
        Interviews &amp; Schedule
      </Text>

      {loading ? (
        <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
      ) : interviews.length === 0 ? (
        <Card>
          <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 16 }}>
            No interviews scheduled yet.
          </Text>
        </Card>
      ) : (
        interviews.map((item) => (
          <Card key={item._id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>
                  {item.companyName}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {item.position} · {item.currentRound}
                </Text>
                <Text style={{ color: theme.info, fontSize: 12, marginTop: 6 }}>
                  {item.interviewDateKey}{item.interviewTime ? ` · ${item.interviewTime}` : ""}
                </Text>
              </View>
              <Badge label={item.status} variant={item.status === "offer" ? "success" : "primary"} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}
