import { Ionicons } from "@expo/vector-icons"
import { StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import { colors, radius, spacing, typography } from "@/constants/theme"

export default function PlaceholderScreen({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  description: string
}) {
  return (
    <Screen>
      <View style={styles.content}>
        <View style={styles.icon}>
          <Ionicons color={colors.primary} name={icon} size={34} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: "center", justifyContent: "center" },
  icon: {
    width: 72,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  title: {
    marginTop: spacing.xl,
    color: colors.staffPrimary,
    fontSize: typography.heading,
    fontWeight: "900",
  },
  description: {
    maxWidth: 300,
    marginTop: spacing.sm,
    color: colors.mutedForeground,
    fontSize: typography.body,
    lineHeight: 22,
    textAlign: "center",
  },
})
