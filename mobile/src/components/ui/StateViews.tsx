import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native"
import { colors, radius, spacing } from "@/constants/theme"

export function LoadingState({ label = "Đang tải dữ liệu..." }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <View style={styles.center}>
      <View style={[styles.icon, { backgroundColor: "#fff1f2" }]}>
        <Ionicons color={colors.danger} name="cloud-offline-outline" size={30} />
      </View>
      <Text style={styles.title}>Không tải được dữ liệu</Text>
      <Text style={styles.description}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} style={styles.button}>
          <Ionicons color={colors.background} name="refresh" size={17} />
          <Text style={styles.buttonText}>Thử lại</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export function LoginRequired({
  title = "Bạn chưa đăng nhập",
  description = "Đăng nhập để sử dụng tính năng này và đồng bộ dữ liệu với CareVia.",
}: {
  title?: string
  description?: string
}) {
  return (
    <View style={styles.center}>
      <View style={styles.icon}>
        <Ionicons color={colors.primary} name="lock-closed-outline" size={30} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      <Pressable onPress={() => router.push("/(auth)/login")} style={styles.button}>
        <Ionicons color={colors.background} name="log-in-outline" size={18} />
        <Text style={styles.buttonText}>Đăng nhập</Text>
      </Pressable>
    </View>
  )
}

export function EmptyBlock({
  icon = "file-tray-outline",
  title,
  description,
  action,
  onPress,
}: {
  icon?: keyof typeof Ionicons.glyphMap
  title: string
  description?: string
  action?: string
  onPress?: () => void
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.icon}>
        <Ionicons color={colors.primary} name={icon} size={30} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action && onPress ? (
        <Pressable onPress={onPress} style={styles.button}>
          <Text style={styles.buttonText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    minHeight: 320,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  empty: {
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: 44,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  icon: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  title: {
    marginTop: spacing.sm,
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  description: {
    maxWidth: 300,
    color: colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  muted: { marginTop: spacing.sm, color: colors.mutedForeground, fontSize: 13 },
  button: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonText: { color: colors.background, fontSize: 14, fontWeight: "800" },
})
