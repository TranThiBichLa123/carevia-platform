import { Ionicons } from "@expo/vector-icons"
import { router, type Href } from "expo-router"
import { useCallback, useState } from "react"
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { colors, radius, spacing } from "@/constants/theme"
import ProfileHero from "@/features/profile/components/ProfileHero"
import { addressLine, genderLabel } from "@/lib/format"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"

export default function ProfileScreen() {
  const status = useSession((state) => state.status)
  const user = useSession((state) => state.user)
  const unreadCount = useSession((state) => state.unreadCount)
  const refreshMe = useSession((state) => state.refreshMe)
  const refreshCounters = useSession((state) => state.refreshCounters)
  const signOut = useSession((state) => state.signOut)
  const [refreshing, setRefreshing] = useState(false)
  const authenticated = status === "authenticated"

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([refreshMe(), refreshCounters()])
    } catch (err) {
      Alert.alert("Không làm mới được", getErrorMessage(err))
    } finally {
      setRefreshing(false)
    }
  }, [refreshMe, refreshCounters])

  function confirmLogout() {
    Alert.alert("Đăng xuất?", "Bạn sẽ cần đăng nhập lại để tiếp tục mua sắm.", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          await signOut()
          router.replace("/(auth)/welcome")
        },
      },
    ])
  }

  const menu: { title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap; route: Href }[] = [
    { title: "Đơn hàng của tôi", subtitle: "Theo dõi mua sắm và thanh toán", icon: "cube-outline", route: "/(client)/orders" },
    { title: "Lịch hẹn trải nghiệm", subtitle: "Các buổi trải nghiệm đã đặt", icon: "calendar-outline", route: "/(client)/(tabs)/bookings" },
    { title: "Thiết bị yêu thích", subtitle: "Danh sách đã lưu", icon: "heart-outline", route: "/(client)/wishlist" },
    { title: "Phân tích của tôi", subtitle: "Chi tiêu và lịch trải nghiệm", icon: "stats-chart-outline", route: "/(client)/analytics" },
    {
      title: "Thông báo",
      subtitle: unreadCount ? `${unreadCount} thông báo chưa đọc` : "Không có thông báo mới",
      icon: "notifications-outline",
      route: "/(client)/notifications",
    },
    { title: "Trợ lý CareVia AI", subtitle: "Tư vấn thiết bị phù hợp làn da", icon: "sparkles-outline", route: "/(client)/ai-assistant" },
    { title: "Cài đặt & bảo mật", subtitle: "Mật khẩu, thông báo, đăng xuất", icon: "settings-outline", route: "/(client)/settings" },
  ]

  const defaultAddress = user?.addresses?.find((item) => item.isDefault) ?? user?.addresses?.[0]

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          authenticated ? (
            <RefreshControl colors={[colors.primary]} onRefresh={onRefresh} refreshing={refreshing} />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Cá nhân</Text>
        <Text style={styles.subtitle}>Quản lý tài khoản và quyền lợi CareVia</Text>
        <View style={styles.hero}>
          <ProfileHero user={user} />
        </View>

        {!authenticated ? (
          <Card style={styles.guest}>
            <Text style={styles.sectionTitle}>Bạn đang xem với tư cách khách</Text>
            <Text style={styles.smallText}>
              Đăng nhập để mua hàng, đặt lịch trải nghiệm và nhắn tin với thương hiệu.
            </Text>
            <PrimaryButton onPress={() => router.push("/(auth)/login")}>Đăng nhập</PrimaryButton>
            <PrimaryButton onPress={() => router.push("/(auth)/sign-up")} variant="secondary">
              Tạo tài khoản
            </PrimaryButton>
          </Card>
        ) : (
          <>
            <Pressable onPress={() => router.push("/(client)/edit-profile")} style={styles.security}>
              <Ionicons color={colors.purple} name="create-outline" size={22} />
              <View style={styles.securityCopy}>
                <Text style={styles.securityTitle}>Chỉnh sửa hồ sơ</Text>
                <Text style={styles.securityText}>Thông tin cá nhân, loại da, mối quan tâm</Text>
              </View>
              <Ionicons color={colors.purple} name="chevron-forward" size={18} />
            </Pressable>

            <View style={styles.summaryGrid}>
              <Summary icon="person-outline" label="Giới tính" value={genderLabel(user?.gender)} />
              <Summary icon="call-outline" label="Liên hệ" value={user?.phone || "Chưa cập nhật"} />
              <Summary icon="sparkles-outline" label="Loại da" value={user?.skinType || "Chưa cập nhật"} />
              <Summary icon="star-outline" label="CarePoints" value={`${user?.loyaltyPoints ?? 0} điểm`} />
            </View>
          </>
        )}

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
              <Ionicons color={colors.mutedForeground} name="chevron-forward" size={19} />
            </Pressable>
          ))}
        </Card>

        {authenticated ? (
          <Card style={styles.addressCard}>
            <View style={styles.addressTop}>
              <View style={styles.flex}>
                <Text style={styles.sectionTitleInline}>Sổ địa chỉ</Text>
                <Text style={styles.smallText}>
                  {user?.addresses?.length
                    ? `${user.addresses.length} địa chỉ đã lưu`
                    : "Chưa có địa chỉ giao hàng"}
                </Text>
              </View>
              <Pressable onPress={() => router.push("/(client)/addresses")} style={styles.addButton}>
                <Ionicons
                  color={colors.primary}
                  name={user?.addresses?.length ? "create-outline" : "add"}
                  size={17}
                />
                <Text style={styles.addText}>{user?.addresses?.length ? "Quản lý" : "Thêm địa chỉ"}</Text>
              </Pressable>
            </View>
            {defaultAddress ? (
              <View style={styles.defaultAddress}>
                <Ionicons color={colors.primary} name="location" size={20} />
                <Text style={styles.addressText}>{addressLine(defaultAddress)}</Text>
              </View>
            ) : (
              <View style={styles.emptyAddress}>
                <Ionicons color={colors.border} name="location-outline" size={38} />
                <Text style={styles.emptyTitle}>Cập nhật địa chỉ nhận hàng</Text>
                <Text style={styles.emptyText}>Giúp CareVia giao hàng nhanh và chính xác hơn.</Text>
              </View>
            )}
          </Card>
        ) : null}

        {authenticated ? (
          <Pressable onPress={confirmLogout} style={styles.logout}>
            <Ionicons color={colors.danger} name="log-out-outline" size={20} />
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </Pressable>
        ) : null}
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
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  flex: { flex: 1 },
  title: { marginTop: spacing.lg, color: colors.staffPrimary, fontSize: 26, fontWeight: "900" },
  subtitle: { marginTop: 4, color: colors.mutedForeground, fontSize: 13 },
  hero: { marginTop: spacing.lg },
  guest: { marginTop: spacing.lg, gap: spacing.md },
  security: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: "#f6efff",
  },
  securityCopy: { flex: 1 },
  securityTitle: { color: colors.purple, fontSize: 14, fontWeight: "900" },
  securityText: { marginTop: 2, color: colors.mutedForeground, fontSize: 12 },
  summaryGrid: { marginTop: spacing.lg, flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  summaryItem: {
    width: "48.5%",
    gap: 4,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  summaryLabel: { color: colors.mutedForeground, fontSize: 11 },
  summaryValue: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  sectionTitle: {
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
    color: colors.staffPrimary,
    fontSize: 17,
    fontWeight: "900",
  },
  sectionTitleInline: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  menuCard: { paddingVertical: spacing.xs },
  menuItem: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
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
  menuTitle: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  menuSubtitle: { marginTop: 2, color: colors.mutedForeground, fontSize: 12 },
  addressCard: { marginTop: spacing.lg, gap: spacing.md },
  addressTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  smallText: { marginTop: 2, color: colors.mutedForeground, fontSize: 12, lineHeight: 18 },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  addText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  defaultAddress: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  addressText: { flex: 1, color: colors.foreground, fontSize: 13, lineHeight: 19 },
  emptyAddress: { alignItems: "center", gap: 4, paddingVertical: spacing.lg },
  emptyTitle: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  emptyText: { color: colors.mutedForeground, fontSize: 12 },
  logout: {
    marginTop: spacing.xxl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: "800" },
})
