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
import { Feather, Ionicons } from "@expo/vector-icons";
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
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: bordered ? 1 : 0,
    borderColor: theme.border,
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
    bg = isDark ? "rgba(59, 130, 246, 0.14)" : "rgba(37, 99, 235, 0.08)";
    text = isDark ? "#93C5FD" : theme.primary;
  } else if (variant === "urgent") {
    bg = isDark ? "rgba(239, 68, 68, 0.14)" : "rgba(239, 68, 68, 0.08)";
    text = isDark ? "#FCA5A5" : theme.urgent;
  } else if (variant === "warning") {
    bg = isDark ? "rgba(234, 179, 8, 0.14)" : "rgba(245, 158, 11, 0.1)";
    text = isDark ? "#FDE047" : "#B45309";
  } else if (variant === "success") {
    bg = isDark ? "rgba(34, 197, 94, 0.14)" : "rgba(16, 185, 129, 0.1)";
    text = isDark ? "#86EFAC" : "#047857";
  } else if (variant === "info") {
    bg = isDark ? "rgba(56, 189, 248, 0.14)" : "rgba(14, 165, 233, 0.1)";
    text = isDark ? "#7DD3FC" : theme.info;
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
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: 6,
          alignSelf: "flex-start",
        },
        style,
      ]}
    >
      <Text
        style={{
          color: text,
          fontSize: 10,
          fontWeight: "600",
          textTransform: "capitalize",
          letterSpacing: 0.2,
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
          borderRadius: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : 1,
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
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 9,
          marginBottom: 12,
        },
        style,
      ]}
    >
      <Feather name="search" size={15} color={theme.textMuted} style={{ marginRight: 8 }} />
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
          <Feather name="x" size={15} color={theme.textSecondary} />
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
          borderWidth: 1.5,
          borderColor: checked ? theme.primary : theme.textMuted,
          backgroundColor: checked ? theme.primary : "transparent",
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {checked && <Feather name="check" size={size * 0.65} color="#FFFFFF" />}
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
        paddingVertical: 36,
        paddingHorizontal: 24,
        marginVertical: 12,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: theme.secondary,
          borderWidth: 1,
          borderColor: theme.border,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
        }}
      >
        <Feather name="inbox" size={20} color={theme.textSecondary} />
      </View>
      <Text
        style={{
          color: theme.text,
          fontSize: 15,
          fontWeight: "600",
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
          marginTop: 4,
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
          marginTop: 18,
          marginBottom: 8,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 11,
            fontWeight: "600",
            textTransform: "uppercase",
            letterSpacing: 0.6,
          }}
        >
          {title}
        </Text>
        {count !== undefined && (
          <View
            style={{
              backgroundColor: theme.secondary,
              borderRadius: 6,
              paddingHorizontal: 5,
              paddingVertical: 1,
            }}
          >
            <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: "600" }}>
              {count}
            </Text>
          </View>
        )}
      </View>
      {actionText && onAction && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7}>
          <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: "500" }}>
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
              <Feather name="x" size={18} color={theme.textSecondary} />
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
