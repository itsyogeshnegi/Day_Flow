import React, { useState, useCallback, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import { ICashflowDashboard } from "@/types";

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function CashflowScreen() {
  const { theme } = useTheme();
  const [dashboard, setDashboard] = useState<ICashflowDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await ApiClient.get<ApiResponse<ICashflowDashboard>>("/cashflow", {
        monthKey: currentMonthKey(),
      });
      if (res.data) setDashboard(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const s = dashboard?.summary;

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
      <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800", marginBottom: 4 }}>
        Money Plan
      </Text>
      <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 14 }}>
        {dashboard?.monthKey || currentMonthKey()} Monthly Cashflow Gauge
      </Text>

      {loading ? (
        <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
      ) : (
        <>
          <Card>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Free Cashflow Left</Text>
            <Text
              style={{
                color: (s?.freeCashflow ?? 0) >= 0 ? theme.success : theme.urgent,
                fontSize: 28,
                fontWeight: "800",
                marginTop: 4,
              }}
            >
              ₹{(s?.freeCashflow ?? 0).toLocaleString()}
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 4 }}>
              Savings Rate: {s?.savingsRatePct ?? 0}%
            </Text>
          </Card>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <Card style={{ flex: 1 }}>
              <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Total Income</Text>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: "800", marginTop: 4 }}>
                ₹{(s?.totalIncome ?? 0).toLocaleString()}
              </Text>
            </Card>
            <Card style={{ flex: 1 }}>
              <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Fixed EMIs/Subs</Text>
              <Text style={{ color: theme.warning, fontSize: 18, fontWeight: "800", marginTop: 4 }}>
                ₹{(s?.fixedCommitmentsTotal ?? 0).toLocaleString()}
              </Text>
            </Card>
          </View>

          <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700", marginTop: 8, marginBottom: 8 }}>
            Entries ({dashboard?.entries.length ?? 0})
          </Text>
          {(dashboard?.entries || []).length === 0 ? (
            <Card>
              <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 14 }}>
                No cashflow entries logged for this month yet.
              </Text>
            </Card>
          ) : (
            (dashboard?.entries || []).map((entry) => (
              <Card key={entry._id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
                      {entry.title}
                    </Text>
                    <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                      <Badge label={entry.type.replace("_", " ")} variant="outline" />
                      <Text style={{ color: theme.textSecondary, fontSize: 11 }}>{entry.dateKey}</Text>
                    </View>
                  </View>
                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: "800" }}>
                    ₹{entry.amount.toLocaleString()}
                  </Text>
                </View>
              </Card>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}
