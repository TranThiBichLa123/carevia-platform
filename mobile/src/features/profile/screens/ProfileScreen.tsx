import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import Card from "@/components/ui/Card"
import ProfileHero from "@/features/profile/components/ProfileHero"
import { colors, radius, spacing } from "@/constants/theme"

const menu = [
  {
    title: "Đơn hàng của tôi",
    subtitle: "Theo dõi mua sắm và thanh toán",
    icon: "cube-outline",
    route: "/(client)/orders",
  },
  {
    title: "Phân tích của tôi",
    subtitle: "Chi tiêu và lịch trải nghiệm",
    icon: "stats-chart-outline",
    route: "/(client)/analytics",
  },
  {
    title: "Thông báo",
    subtitle: "2 thông báo chưa đọc",
    icon: "notifications-outline",
    route: "/(client)/notifications",
  },
  {
    title: "Cài đặt & bảo mật",
    subtitle: "Tùy chỉnh tài khoản CareVia",
    icon: "settings-outline",
    route: "/(client)/settings",
  },
] as const

export default function ProfileScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Cá nhân</Text>
        <Text style={styles.subtitle}>
          Quản lý tài khoản và quyền lợi CareVia
        </Text>
        <View style={styles.hero}>
          <ProfileHero />
        </View>

        <View style={styles.security}>
          <Ionicons
            color={colors.purple}
            name="shield-checkmark-outline"
            size={22}
          />
          <View style={styles.securityCopy}>
            <Text style={styles.securityTitle}>Bảo mật tài khoản</Text>
            <Text style={styles.securityText}>
              Email đã xác minh · Mật khẩu an toàn
            </Text>
          </View>
          <Ionicons color={colors.purple} name="chevron-forward" size={18} />
        </View>

        <View style={styles.summaryGrid}>
          <Summary icon="person-outline" label="Tài khoản" value="Bích La" />
          <Summary icon="call-outline" label="Liên hệ" value="0987654321" />
          <Summary icon="sparkles-outline" label="Loại da" value="Da hỗn hợp" />
          <Summary icon="star-outline" label="CarePoints" value="0 điểm" />
        </View>

        <Text style={styles.sectionTitle}>Thông tin và tiện ích</Text>
        <Card style={styles.menuCard}>
          {menu.map((item, index) => (
            <Pressable
              key={item.title}
              onPress={() => router.push(item.route)}
              style={[styles.menuItem, index > 0 && styles.menuBorder]}
            >
              <View style={styles.menuIcon}>
                <Ionicons color={colors.primary} name={item.icon} size={21} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons
                color={colors.mutedForeground}
                name="chevron-forward"
                size={19}
              />
            </Pressable>
          ))}
        </Card>

        <Card style={styles.addressCard}>
          <View style={styles.addressTop}>
            <View>
              <Text style={styles.sectionTitle}>Sổ địa chỉ</Text>
              <Text style={styles.smallText}>Chưa có địa chỉ giao hàng</Text>
            </View>
            <Pressable style={styles.addButton}>
              <Ionicons color={colors.primary} name="add" size={17} />
              <Text style={styles.addText}>Thêm địa chỉ</Text>
            </Pressable>
          </View>
          <View style={styles.emptyAddress}>
            <Ionicons color={colors.border} name="location-outline" size={38} />
            <Text style={styles.emptyTitle}>Cập nhật địa chỉ nhận hàng</Text>
            <Text style={styles.emptyText}>
              Giúp CareVia giao hàng nhanh và chính xác hơn.
            </Text>
          </View>
        </Card>

        <Pressable
          onPress={() => router.replace("/(auth)/welcome")}
          style={styles.logout}
        >
          <Ionicons color={colors.danger} name="log-out-outline" size={20} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

function Summary({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  return (
    <View style={styles.summaryItem}>
      <Ionicons color={colors.primary} name={icon} size={21} />
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text numberOfLines={1} style={styles.summaryValue}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  title: {
    marginTop: spacing.md,
    color: colors.staffPrimary,
    fontSize: 24,
    fontWeight: "900",
  },
  subtitle: { marginTop: 3, color: colors.mutedForeground, fontSize: 12 },
  hero: { marginTop: spacing.lg },
  security: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: "#faf5ff",
  },
  securityCopy: { flex: 1 },
  securityTitle: { color: colors.purple, fontSize: 13, fontWeight: "800" },
  securityText: { marginTop: 2, color: colors.purple, fontSize: 10 },
  summaryGrid: {
    marginTop: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  summaryItem: {
    width: "47.5%",
    minHeight: 112,
    justifyContent: "center",
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  summaryLabel: {
    marginTop: spacing.sm,
    color: colors.mutedForeground,
    fontSize: 10,
  },
  summaryValue: {
    marginTop: 3,
    color: colors.staffPrimary,
    fontSize: 14,
    fontWeight: "900",
  },
  sectionTitle: {
    marginTop: spacing.xxl,
    color: colors.staffPrimary,
    fontSize: 17,
    fontWeight: "900",
  },
  menuCard: { marginTop: spacing.md, paddingVertical: 0 },
  menuItem: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  menuBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  menuIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  menuCopy: { flex: 1 },
  menuTitle: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  menuSubtitle: { marginTop: 3, color: colors.mutedForeground, fontSize: 10 },
  addressCard: { marginTop: spacing.lg },
  addressTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  smallText: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 11,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.pill,
  },
  addText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  emptyAddress: {
    marginTop: spacing.xl,
    alignItems: "center",
    padding: spacing.xxl,
    borderRadius: radius.lg,
    backgroundColor: colors.canvas,
  },
  emptyTitle: {
    marginTop: spacing.md,
    color: colors.staffPrimary,
    fontSize: 13,
    fontWeight: "800",
  },
  emptyText: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 10,
    textAlign: "center",
  },
  logout: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: radius.lg,
    backgroundColor: "#fffafa",
  },
  logoutText: { color: colors.danger, fontSize: 13, fontWeight: "800" },
})
