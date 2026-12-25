import React, { useState, useCallback, useEffect } from "react";
import { View, Text, ScrollView, RefreshControl, ActivityIndicator } from "react-native";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Badge } from "@/components/ui/NativeComponents";
import { ApiClient, ApiResponse } from "@/services/api/client";
import { IFitnessDashboard } from "@/types";

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function FitnessScreen() {
  const { theme } = useTheme();
  const [dashboard, setDashboard] = useState<IFitnessDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await ApiClient.get<ApiResponse<IFitnessDashboard>>("/fitness", {
        dateKey: todayKey(),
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
        Food &amp; Fitness
      </Text>
      <Text style={{ color: theme.textSecondary, fontSize: 12, marginBottom: 14 }}>
        {dashboard?.dateKey || todayKey()} Calorie Summary
      </Text>

      {loading ? (
        <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Card style={{ flex: 1 }}>
              <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Consumed</Text>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: "800", marginTop: 4 }}>
                {s?.caloriesConsumed ?? 0} kcal
              </Text>
            </Card>
            <Card style={{ flex: 1 }}>
              <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Burned</Text>
              <Text style={{ color: theme.warning, fontSize: 20, fontWeight: "800", marginTop: 4 }}>
                {s?.caloriesBurned ?? 0} kcal
              </Text>
            </Card>
          </View>

          <Card>
            <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Net Calories</Text>
            <Text style={{ color: theme.success, fontSize: 24, fontWeight: "800", marginTop: 2 }}>
              {s?.netCalories ?? 0} kcal
            </Text>
          </Card>

          <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700", marginTop: 8, marginBottom: 8 }}>
            Meals ({dashboard?.foods.length ?? 0})
          </Text>
          {(dashboard?.foods || []).length === 0 ? (
            <Card>
              <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 12 }}>
                No meals logged today yet.
              </Text>
            </Card>
          ) : (
            (dashboard?.foods || []).map((f) => (
              <Card key={f._id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>{f.foodName}</Text>
                    <Badge label={f.mealType} variant="outline" style={{ marginTop: 4 }} />
                  </View>
                  <Text style={{ color: theme.text, fontSize: 14, fontWeight: "800" }}>
                    {f.calories} kcal
                  </Text>
                </View>
              </Card>
            ))
          )}

          <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700", marginTop: 8, marginBottom: 8 }}>
            Exercise &amp; Runs ({dashboard?.exercises.length ?? 0})
          </Text>
          {(dashboard?.exercises || []).length === 0 ? (
            <Card>
              <Text style={{ color: theme.textSecondary, textAlign: "center", paddingVertical: 12 }}>
                No workouts logged today yet.
              </Text>
            </Card>
          ) : (
            (dashboard?.exercises || []).map((ex) => (
              <Card key={ex._id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>{ex.title}</Text>
                    <Text style={{ color: theme.textSecondary, fontSize: 11, marginTop: 2 }}>
                      {ex.activityType} · {ex.durationMinutes}m{ex.distanceKm ? ` · ${ex.distanceKm} km` : ""}
                    </Text>
                  </View>
                  <Text style={{ color: theme.warning, fontSize: 14, fontWeight: "800" }}>
                    -{ex.caloriesBurned} kcal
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
