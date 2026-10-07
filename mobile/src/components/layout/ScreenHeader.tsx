import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { ReactNode } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { colors, radius, spacing } from "@/constants/theme"

type ScreenHeaderProps = {
  title: string
  subtitle?: string
  back?: boolean
  action?: ReactNode
}

export default function ScreenHeader({
  title,
  subtitle,
  back = false,
  action,
}: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {back ? (
        <Pressable
          accessibilityLabel="Quay lại"
          hitSlop={10}
          onPress={() => router.back()}
          style={styles.back}
        >
          <Ionicons color={colors.staffPrimary} name="chevron-back" size={22} />
        </Pressable>
      ) : null}
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  copy: { flex: 1 },
  title: { color: colors.staffPrimary, fontSize: 22, fontWeight: "900" },
  subtitle: {
    marginTop: 2,
    color: colors.mutedForeground,
    fontSize: 12,
  },
})
