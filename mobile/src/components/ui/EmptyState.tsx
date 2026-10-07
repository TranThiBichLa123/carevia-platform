import { Ionicons } from "@expo/vector-icons"
import { StyleSheet, Text, View } from "react-native"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { colors, radius, spacing } from "@/constants/theme"

export default function EmptyState({
  title,
  description,
  action,
  onPress,
}: {
  title: string
  description: string
  action: string
  onPress: () => void
}) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <Ionicons color={colors.primary} name="calendar-outline" size={34} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      <View style={styles.action}>
        <PrimaryButton onPress={onPress}>{action}</PrimaryButton>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: 52,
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
    marginTop: spacing.lg,
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  description: {
    marginTop: spacing.sm,
    color: colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  action: { width: 190, marginTop: spacing.xl },
})
