import { Ionicons } from "@expo/vector-icons"
import { StyleSheet, Text, View } from "react-native"
import { colors, radius, spacing } from "@/constants/theme"

export default function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.mark}>
        <Ionicons color={colors.background} name="heart" size={20} />
      </View>
      <Text style={styles.name}>
        Care<Text style={styles.nameDark}>Via</Text>
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  brand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  mark: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  name: { color: colors.primary, fontSize: 25, fontWeight: "900" },
  nameDark: { color: colors.staffPrimary },
})
