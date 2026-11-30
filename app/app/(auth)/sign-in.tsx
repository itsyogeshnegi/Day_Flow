import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSignIn } from "@clerk/clerk-expo";
import * as SecureStore from "expo-secure-store";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Button, Input } from "@/components/ui/NativeComponents";

export default function SignInScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { signIn, setActive, isLoaded } = useSignIn();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please provide email and password.");
      return;
    }

    if (!isLoaded) return;
    setLoading(true);

    try {
      const result = await signIn.create({
        identifier: email.trim(),
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Sign In", "Additional verification steps required.");
      }
    } catch (err: any) {
      Alert.alert("Sign In Failed", err.errors?.[0]?.message || err.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    try {
      await SecureStore.setItemAsync("clerk-session-token", "user_dayflow_demo_default");
      router.replace("/(tabs)");
    } catch {
      router.replace("/(tabs)");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: theme.background }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <View style={{ alignItems: "center", marginBottom: 32 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: theme.primary,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 28, color: "#FFF" }}>⚡</Text>
          </View>
          <Text style={{ color: theme.text, fontSize: 26, fontWeight: "800" }}>
            DayFlow
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, marginTop: 4 }}>
            High-Performance Engineering Productivity
          </Text>
        </View>

        <Card>
          <Input
            label="Email Address"
            placeholder="engineer@company.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />

          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Button
            title="Sign In"
            onPress={handleSignIn}
            loading={loading}
            style={{ marginTop: 8 }}
          />

          <View style={{ alignItems: "center", marginTop: 14 }}>
            <TouchableOpacity onPress={() => router.push("/(auth)/sign-up" as any)}>
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                Don't have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign Up</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Demo Mode Button */}
        <View style={{ marginTop: 20 }}>
          <Button
            title="Continue as Demo Engineer"
            variant="secondary"
            onPress={handleDemoSignIn}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
