import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSignUp } from "@clerk/clerk-expo";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Button, Input } from "@/components/ui/NativeComponents";

export default function SignUpScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { signUp, setActive, isLoaded } = useSignUp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please provide email and password.");
      return;
    }

    if (!isLoaded) return;
    setLoading(true);

    try {
      await signUp.create({
        emailAddress: email.trim(),
        password,
      });

      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
    } catch (err: any) {
      Alert.alert("Sign Up Failed", err.errors?.[0]?.message || err.message || "Failed to sign up.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!code) return;
    if (!isLoaded) return;
    setLoading(true);

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code: code.trim(),
      });

      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Verification", "Verification incomplete.");
      }
    } catch (err: any) {
      Alert.alert("Verification Failed", err.errors?.[0]?.message || err.message);
    } finally {
      setLoading(false);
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
        <View style={{ alignItems: "center", marginBottom: 28 }}>
          <Image
            source={require("../../assets/images/icon.png")}
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              marginBottom: 14,
            }}
            resizeMode="cover"
          />
          <Text
            style={{
              color: theme.text,
              fontSize: 24,
              fontWeight: "700",
              letterSpacing: -0.4,
            }}
          >
            Create Account
          </Text>
        </View>

        <Card>
          {!pendingVerification ? (
            <>
              <Input
                label="Email Address"
                placeholder="engineer@company.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />

              <Input
                label="Password"
                placeholder="At least 8 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              <Button
                title="Create Account"
                onPress={handleSignUp}
                loading={loading}
                style={{ marginTop: 8 }}
              />
            </>
          ) : (
            <>
              <Input
                label="Verification Code"
                placeholder="Enter 6-digit code"
                value={code}
                onChangeText={setCode}
                keyboardType="numeric"
              />

              <Button
                title="Verify Email & Continue"
                onPress={handleVerify}
                loading={loading}
                style={{ marginTop: 8 }}
              />
            </>
          )}

          <View style={{ alignItems: "center", marginTop: 14 }}>
            <TouchableOpacity onPress={() => router.push("/(auth)/sign-in" as any)}>
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                Already have an account?{" "}
                <Text style={{ color: theme.primary, fontWeight: "700" }}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
