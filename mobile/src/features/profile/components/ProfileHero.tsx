import { Ionicons } from "@expo/vector-icons"
import { StyleSheet, Text, View } from "react-native"
import RemoteImage from "@/components/ui/RemoteImage"
import { colors, radius, shadow, spacing } from "@/constants/theme"
import type { Me } from "@/services/api/types"

export default function ProfileHero({ user }: { user: Me | null }) {
  const name = user?.fullName || user?.username || "Khách"
  const hasAvatar = Boolean(user?.avatarUrl && /^https?:\/\/.+\.(png|jpe?g|webp|gif)/i.test(user.avatarUrl))

  return (
    <View style={styles.card}>
      <View style={styles.cover}>
        <View style={styles.bubbleOne} />
        <View style={styles.bubbleTwo} />
      </View>
      <View style={styles.profileRow}>
        {hasAvatar ? (
          <RemoteImage style={styles.avatar} uri={user?.avatarUrl} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.copy}>
          <View style={styles.nameRow}>
            <Text numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{(user?.membershipLevel ?? "BASIC").toUpperCase()}</Text>
            </View>
          </View>
          <Text numberOfLines={1} style={styles.email}>
            {user?.email ?? "Đăng nhập để đồng bộ tài khoản"}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Ionicons color={colors.warning} name="star" size={15} />
              <Text style={styles.metaText}>{user?.loyaltyPoints ?? 0} CarePoints</Text>
            </View>
            {user?.clientCode ? (
              <View style={styles.meta}>
                <Text style={styles.codeLabel}>Mã KH:</Text>
                <Text style={styles.code}>{user.clientCode}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: radius.xl,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  cover: { height: 86, overflow: "hidden", backgroundColor: colors.primary },
  bubbleOne: {
    position: "absolute",
    right: -30,
    top: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  bubbleTwo: {
    position: "absolute",
    left: 40,
    bottom: -60,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(23,62,119,0.18)",
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.md,
    marginTop: -34,
    padding: spacing.lg,
    paddingTop: 0,
  },
  avatar: {
    width: 76,
    height: 76,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.background,
    borderRadius: radius.pill,
    backgroundColor: colors.staffPrimary,
  },
  avatarText: { color: colors.background, fontSize: 28, fontWeight: "900" },
  copy: { flex: 1, paddingBottom: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { flexShrink: 1, color: colors.staffPrimary, fontSize: 19, fontWeight: "900" },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.warningLight,
  },
  badgeText: { color: colors.warning, fontSize: 9, fontWeight: "900" },
  email: { marginTop: 2, color: colors.mutedForeground, fontSize: 12 },
  metaRow: { marginTop: spacing.sm, flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { color: colors.foreground, fontSize: 12, fontWeight: "700" },
  codeLabel: { color: colors.mutedForeground, fontSize: 11 },
  code: { color: colors.primary, fontSize: 11, fontWeight: "800" },
})
