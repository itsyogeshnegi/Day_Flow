import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
  ViewStyle,
  TextStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme/ThemeContext";

// --- Card ---
interface CardProps {
  children?: any;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  bordered?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  bordered = true,
}) => {
  const { theme } = useTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: theme.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: bordered ? 1 : 0,
    borderColor: theme.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  };

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        style={[cardStyle, style]}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};

// --- Badge ---
type BadgeVariant =
  | "default"
  | "primary"
  | "urgent"
  | "warning"
  | "success"
  | "info"
  | "outline";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = "default",
  style,
}) => {
  const { theme, isDark } = useTheme();

  let bg = theme.secondary;
  let text = theme.textSecondary;
  let border = "transparent";

  if (variant === "primary") {
    bg = isDark ? "rgba(99, 102, 241, 0.2)" : "rgba(79, 70, 229, 0.12)";
    text = theme.primary;
  } else if (variant === "urgent") {
    bg = isDark ? "rgba(244, 63, 94, 0.2)" : "rgba(244, 63, 94, 0.12)";
    text = theme.urgent;
  } else if (variant === "warning") {
    bg = isDark ? "rgba(245, 158, 11, 0.2)" : "rgba(245, 158, 11, 0.12)";
    text = theme.warning;
  } else if (variant === "success") {
    bg = isDark ? "rgba(16, 185, 129, 0.2)" : "rgba(16, 185, 129, 0.12)";
    text = theme.success;
  } else if (variant === "info") {
    bg = isDark ? "rgba(6, 182, 212, 0.2)" : "rgba(6, 182, 212, 0.12)";
    text = theme.info;
  } else if (variant === "outline") {
    bg = "transparent";
    text = theme.textSecondary;
    border = theme.border;
  }

  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: variant === "outline" ? 1 : 0,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 8,
          alignSelf: "flex-start",
        },
        style,
      ]}
    >
      <Text
        style={{
          color: text,
          fontSize: 10,
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {label}
      </Text>
    </View>
  );
};

// --- Button ---
type ButtonVariant = "primary" | "secondary" | "destructive" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  style,
  icon,
}) => {
  const { theme } = useTheme();

  let bg = theme.primary;
  let text = theme.primaryForeground;
  let border = "transparent";

  if (variant === "secondary") {
    bg = theme.secondary;
    text = theme.text;
  } else if (variant === "destructive") {
    bg = theme.urgent;
    text = "#FFFFFF";
  } else if (variant === "outline") {
    bg = "transparent";
    text = theme.text;
    border = theme.border;
  } else if (variant === "ghost") {
    bg = "transparent";
    text = theme.primary;
  }

  const paddingV = size === "sm" ? 8 : size === "lg" ? 16 : 12;
  const paddingH = size === "sm" ? 12 : size === "lg" ? 24 : 16;
  const fontSize = size === "sm" ? 12 : size === "lg" ? 15 : 13;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: variant === "outline" ? 1 : 0,
          paddingVertical: paddingV,
          paddingHorizontal: paddingH,
          borderRadius: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
          gap: 6,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={text} />
      ) : (
        <>
          {icon}
          <Text style={{ color: text, fontWeight: "600", fontSize }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

// --- Input ---
interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  error?: string;
  keyboardType?: "default" | "email-address" | "numeric";
  style?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  multiline,
  numberOfLines,
  error,
  keyboardType = "default",
  style,
}) => {
  const { theme } = useTheme();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPasswordField = Boolean(secureTextEntry);

  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label && (
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 12,
            fontWeight: "600",
            marginBottom: 6,
          }}
        >
          {label}
        </Text>
      )}
      <View style={{ position: "relative", justifyContent: "center" }}>
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={theme.textMuted}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isPasswordField && !passwordVisible}
          autoCapitalize={isPasswordField || keyboardType === "email-address" ? "none" : "sentences"}
          autoCorrect={isPasswordField || keyboardType === "email-address" ? false : true}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          style={{
            backgroundColor: theme.inputBackground,
            color: theme.text,
            borderWidth: 1,
            borderColor: error ? theme.urgent : theme.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingRight: isPasswordField ? 44 : 14,
            paddingVertical: multiline ? 12 : 11,
            fontSize: 14,
            textAlignVertical: multiline ? "top" : "center",
            minHeight: multiline && numberOfLines ? numberOfLines * 22 : undefined,
          }}
        />
        {isPasswordField && (
          <TouchableOpacity
            onPress={() => setPasswordVisible((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{
              position: "absolute",
              right: 12,
              padding: 4,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons
              name={passwordVisible ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && (
        <Text style={{ color: theme.urgent, fontSize: 11, marginTop: 4 }}>
          {error}
        </Text>
      )}
    </View>
  );
};

// --- SearchBar ---
interface SearchBarProps {
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  style?: ViewStyle;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Search...",
  value,
  onChangeText,
  onClear,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: theme.inputBackground,
          borderColor: theme.border,
          borderWidth: 1,
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 8,
          marginBottom: 12,
        },
        style,
      ]}
    >
      <Text style={{ marginRight: 8, color: theme.textSecondary }}>🔍</Text>
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        value={value}
        onChangeText={onChangeText}
        style={{
          flex: 1,
          color: theme.text,
          fontSize: 13,
          padding: 0,
        }}
      />
      {value.length > 0 && onClear && (
        <TouchableOpacity onPress={onClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "bold" }}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// --- Checkbox ---
interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  size?: number;
  style?: ViewStyle;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onToggle,
  size = 22,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.7}
      style={[
        {
          width: size,
          height: size,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: checked ? theme.primary : theme.border,
          backgroundColor: checked ? theme.primary : "transparent",
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {checked && (
        <Text style={{ color: "#FFFFFF", fontSize: size * 0.6, fontWeight: "bold" }}>
          ✓
        </Text>
      )}
    </TouchableOpacity>
  );
};

// --- ProgressBar ---
interface ProgressBarProps {
  progress: number; // 0 to 100
  color?: string;
  height?: number;
  style?: ViewStyle;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color,
  height = 6,
  style,
}) => {
  const { theme } = useTheme();
  const barColor = color || theme.primary;
  const clamped = Math.max(0, Math.min(100, progress));

  return (
    <View
      style={[
        {
          height,
          backgroundColor: theme.secondary,
          borderRadius: height / 2,
          overflow: "hidden",
          width: "100%",
        },
        style,
      ]}
    >
      <View
        style={{
          height: "100%",
          width: `${clamped}%`,
          backgroundColor: barColor,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
};

// --- SkeletonLoader ---
interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = "100%",
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.secondary,
          opacity: 0.6,
        },
        style,
      ]}
    />
  );
};

// --- EmptyState ---
interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = "📂",
  title,
  description,
  actionTitle,
  onAction,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
        marginVertical: 20,
      }}
    >
      <Text style={{ fontSize: 40, marginBottom: 12 }}>{icon}</Text>
      <Text
        style={{
          color: theme.text,
          fontSize: 16,
          fontWeight: "bold",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: theme.textSecondary,
          fontSize: 12,
          textAlign: "center",
          marginTop: 6,
          maxWidth: 260,
          lineHeight: 18,
        }}
      >
        {description}
      </Text>
      {actionTitle && onAction && (
        <Button
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          size="sm"
          style={{ marginTop: 16 }}
        />
      )}
    </View>
  );
};

// --- SectionHeader ---
interface SectionHeaderProps {
  title: string;
  count?: number;
  actionText?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  count,
  actionText,
  onAction,
  style,
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginVertical: 10,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>
          {title}
        </Text>
        {count !== undefined && (
          <View
            style={{
              backgroundColor: theme.secondary,
              borderRadius: 10,
              paddingHorizontal: 6,
              paddingVertical: 1,
            }}
          >
            <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: "600" }}>
              {count}
            </Text>
          </View>
        )}
      </View>
      {actionText && onAction && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
          <Text style={{ color: theme.primary, fontSize: 12, fontWeight: "600" }}>
            {actionText}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// --- ModalSheet ---
interface ModalSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children?: any;
}

export const ModalSheet: React.FC<ModalSheetProps> = ({
  visible,
  onClose,
  title,
  children,
}) => {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "flex-end",
        }}
      >
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={onClose}
        />
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 20,
            maxHeight: "85%",
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <Text style={{ color: theme.text, fontSize: 17, fontWeight: "bold" }}>
              {title}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={{ color: theme.textSecondary, fontSize: 16, fontWeight: "bold" }}>
                ✕
              </Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
