import { Ionicons } from "@expo/vector-icons"
import { StyleSheet, Text, View } from "react-native"
import { colors, radius, shadow, spacing } from "@/constants/theme"

export default function ProfileHero() {
  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <View style={styles.bubbleOne} />
        <View style={styles.bubbleTwo} />
      </View>
      <View style={styles.profileRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>B</Text>
        </View>
        <View style={styles.copy}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>Bích La</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>BASIC</Text>
            </View>
          </View>
          <Text style={styles.email}>bichla12005@gmail.com</Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Ionicons color={colors.warning} name="star" size={15} />
              <Text style={styles.metaText}>0 CarePoints</Text>
            </View>
            <View style={styles.meta}>
              <Text style={styles.codeLabel}>Mã KH:</Text>
              <Text style={styles.code}>CLI268B8D2A</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  cover: { height: 74, overflow: "hidden", backgroundColor: colors.primary },
  bubbleOne: {
    position: "absolute",
    right: 26,
    top: -42,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.13)",
  },
  bubbleTwo: {
    position: "absolute",
    left: 24,
    top: -56,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  profileRow: {
    minHeight: 116,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: 84,
    height: 84,
    marginTop: -34,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.background,
    borderRadius: radius.pill,
    backgroundColor: "#e7f8f6",
  },
  avatarText: { color: "#078f83", fontSize: 30, fontWeight: "900" },
  copy: { flex: 1, marginTop: spacing.md },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { color: colors.foreground, fontSize: 20, fontWeight: "900" },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.warningLight,
  },
  badgeText: { color: colors.warning, fontSize: 8, fontWeight: "900" },
  email: { marginTop: 2, color: colors.mutedForeground, fontSize: 11 },
  metaRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.muted,
  },
  metaText: { color: colors.staffPrimary, fontSize: 9, fontWeight: "800" },
  codeLabel: { color: colors.mutedForeground, fontSize: 8 },
  code: {
    color: colors.primary,
    fontFamily: "monospace",
    fontSize: 8,
    fontWeight: "900",
  },
})
