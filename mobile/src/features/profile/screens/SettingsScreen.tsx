import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useEffect, useState } from "react"
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import { ENV } from "@/config/env"
import { colors, radius, spacing } from "@/constants/theme"
import { useSession } from "@/lib/store"

const SETTINGS_KEY = "carevia_notification_settings"

const notificationSettings = [
  ["Thông báo qua Email", "Nhận thông báo qua email", true],
  ["Thông báo đẩy", "Nhận thông báo trên thiết bị", true],
  ["Xác nhận booking", "Khi booking được cập nhật", true],
  ["Nhắc nhở booking", "Nhắc trước 24 giờ", true],
  ["Cập nhật đơn hàng", "Khi trạng thái đơn thay đổi", true],
  ["Thanh toán thành công", "Khi giao dịch được xác nhận", true],
  ["Ưu đãi & Voucher", "Nhận thông tin khuyến mãi", false],
] as const

export default function SettingsScreen() {
  const user = useSession((state) => state.user)
  const authenticated = useSession((state) => state.status === "authenticated")
  const signOut = useSession((state) => state.signOut)
  const [enabled, setEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(
      notificationSettings.map(([title, , value]) => [title, value]),
    ),
  )

  // Tùy chọn thông báo lưu trên máy (backend chưa có API cấu hình kênh thông báo)
  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY)
      .then((raw) => {
        if (raw) setEnabled((current) => ({ ...current, ...JSON.parse(raw) }))
      })
      .catch(() => undefined)
  }, [])

  function toggle(title: string, value: boolean) {
    setEnabled((current) => {
      const next = { ...current, [title]: value }
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => undefined)
      return next
    })
  }

  function logout() {
    Alert.alert("Đăng xuất?", "Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng CareVia.", [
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

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          back
          subtitle="Bảo mật và tùy chọn ứng dụng"
          title="Cài đặt"
        />

        <Card style={styles.section}>
          <SectionTitle
            icon="shield-checkmark-outline"
            title="Bảo mật tài khoản"
          />
          <SettingRow
            icon="mail-outline"
            subtitle={user?.email ?? "Chưa đăng nhập"}
            title="Email"
            trailing={user?.status === "ACTIVE" ? "Đã xác minh" : authenticated ? "Đang hoạt động" : "—"}
          />
          <SettingRow
            icon="key-outline"
            onPress={() =>
              authenticated
                ? router.push("/(client)/change-password")
                : router.push("/(auth)/login")
            }
            subtitle="Cập nhật mật khẩu đăng nhập"
            title="Đổi mật khẩu"
            trailing="Thay đổi"
          />
          <SettingRow
            icon="location-outline"
            onPress={() => router.push("/(client)/addresses")}
            subtitle="Quản lý địa chỉ giao hàng"
            title="Sổ địa chỉ"
            trailing={`${user?.addresses?.length ?? 0} địa chỉ`}
          />
        </Card>

        <Card style={styles.section}>
          <SectionTitle
            icon="notifications-outline"
            title="Kênh nhận thông báo"
          />
          {notificationSettings.map(([title, subtitle]) => (
            <View key={title} style={styles.toggleRow}>
              <View style={styles.toggleIcon}>
                <Ionicons
                  color={colors.primary}
                  name="notifications-outline"
                  size={18}
                />
              </View>
              <View style={styles.toggleCopy}>
                <Text style={styles.rowTitle}>{title}</Text>
                <Text style={styles.rowSubtitle}>{subtitle}</Text>
              </View>
              <Switch
                onValueChange={(value) => toggle(title, value)}
                thumbColor={colors.background}
                trackColor={{ false: colors.border, true: colors.primary }}
                value={enabled[title]}
              />
            </View>
          ))}
        </Card>

        <Card style={styles.section}>
          <SectionTitle icon="globe-outline" title="Tùy chọn hiển thị" />
          <SettingRow
            icon="language-outline"
            subtitle="Ngôn ngữ giao diện"
            title="Ngôn ngữ"
            trailing="Tiếng Việt"
          />
          <SettingRow
            icon="cash-outline"
            subtitle="Đơn vị hiển thị giá"
            title="Tiền tệ"
            trailing="VND"
          />
          <SettingRow
            icon="server-outline"
            subtitle={ENV.API_URL}
            title="Máy chủ"
            trailing="API"
          />
        </Card>

        {authenticated ? (
        <View style={styles.danger}>
          <View style={styles.dangerHeading}>
            <Ionicons color={colors.danger} name="warning-outline" size={20} />
            <Text style={styles.dangerTitle}>Vùng nguy hiểm</Text>
          </View>
          <Text style={styles.dangerLabel}>Đăng xuất khỏi tài khoản</Text>
          <Text style={styles.dangerText}>
            Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng CareVia.
          </Text>
          <Pressable onPress={logout} style={styles.logout}>
            <Ionicons color={colors.danger} name="log-out-outline" size={18} />
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </Pressable>
        </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

function SectionTitle({
  icon,
  title,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons color={colors.primary} name={icon} size={20} />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  )
}

function SettingRow({
  icon,
  title,
  subtitle,
  trailing,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle: string
  trailing: string
  onPress?: () => void
}) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={styles.toggleRow}>
      <View style={styles.toggleIcon}>
        <Ionicons color={colors.primary} name={icon} size={18} />
      </View>
      <View style={styles.toggleCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.trailing}>
        <Text style={styles.trailingText}>{trailing}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  section: { marginTop: spacing.lg, paddingTop: spacing.md, paddingBottom: 0 },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  sectionTitle: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  toggleRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  toggleIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  toggleCopy: { flex: 1 },
  rowTitle: { color: colors.staffPrimary, fontSize: 12, fontWeight: "800" },
  rowSubtitle: { marginTop: 3, color: colors.mutedForeground, fontSize: 10 },
  trailing: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  trailingText: { color: colors.primary, fontSize: 9, fontWeight: "800" },
  danger: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: radius.lg,
    backgroundColor: "#fffafa",
  },
  dangerHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  dangerTitle: { color: colors.danger, fontSize: 14, fontWeight: "900" },
  dangerLabel: {
    marginTop: spacing.xl,
    color: colors.staffPrimary,
    fontSize: 13,
    fontWeight: "800",
  },
  dangerText: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 10,
  },
  logout: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
  },
  logoutText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
})
