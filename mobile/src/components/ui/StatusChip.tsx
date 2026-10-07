import { StyleSheet, Text, View } from "react-native"
import { colors, radius } from "@/constants/theme"

type Tone = "info" | "success" | "warning" | "danger" | "neutral"

const tones = {
  info: { backgroundColor: colors.primaryLight, color: colors.primary },
  success: { backgroundColor: colors.successLight, color: colors.success },
  warning: { backgroundColor: colors.warningLight, color: colors.warning },
  danger: { backgroundColor: "#fff1f2", color: colors.danger },
  neutral: { backgroundColor: colors.muted, color: colors.mutedForeground },
}

export default function StatusChip({
  label,
  tone = "neutral",
}: {
  label: string
  tone?: Tone
}) {
  return (
    <View
      style={[styles.chip, { backgroundColor: tones[tone].backgroundColor }]}
    >
      <Text style={[styles.label, { color: tones[tone].color }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  label: { fontSize: 10, fontWeight: "800" },
})
