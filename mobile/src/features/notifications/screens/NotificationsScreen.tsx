import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import { colors, radius, spacing } from "@/constants/theme"

const notifications = [
  {
    id: "booking",
    type: "Xác nhận booking",
    title: "Booking đã được xác nhận",
    text: "Lịch trải nghiệm SkinPro Gen 2 đã được xác nhận cho ngày 15/05/2026.",
    time: "1 giờ trước",
    icon: "calendar-outline",
    unread: true,
  },
  {
    id: "order",
    type: "Đơn hàng xử lý",
    title: "Đơn hàng đang xử lý",
    text: "Đơn hàng #ORD20260505001 đang được chuẩn bị giao hàng.",
    time: "2 giờ trước",
    icon: "cube-outline",
    unread: true,
  },
  {
    id: "payment",
    type: "Thanh toán",
    title: "Thanh toán thành công",
    text: "Thanh toán 2.990.000₫ cho đơn hàng đã hoàn tất.",
    time: "1 ngày trước",
    icon: "card-outline",
    unread: false,
  },
  {
    id: "reminder",
    type: "Nhắc lịch",
    title: "Nhắc nhở lịch hẹn",
    text: "Bạn có lịch trải nghiệm vào ngày mai lúc 09:30.",
    time: "2 ngày trước",
    icon: "alarm-outline",
    unread: false,
  },
  {
    id: "promotion",
    type: "Khuyến mãi",
    title: "Ưu đãi đặc biệt",
    text: "Giảm giá 20% cho thiết bị chăm sóc da trong tuần này.",
    time: "4 ngày trước",
    icon: "gift-outline",
    unread: false,
  },
] as const

export default function NotificationsScreen() {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [read, setRead] = useState<string[]>([])
  const visible = notifications.filter(
    (item) => !unreadOnly || (item.unread && !read.includes(item.id)),
  )

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          action={
            <Pressable
              onPress={() => setRead(notifications.map((item) => item.id))}
              style={styles.readAll}
            >
              <Ionicons
                color={colors.primary}
                name="checkmark-done"
                size={18}
              />
              <Text style={styles.readAllText}>Đọc tất cả</Text>
            </Pressable>
          }
          back
          subtitle="Cập nhật mới nhất từ CareVia"
          title="Thông báo"
        />
        <View style={styles.filters}>
          <Pressable
            onPress={() => setUnreadOnly(false)}
            style={[styles.filter, !unreadOnly && styles.filterActive]}
          >
            <Text
              style={[
                styles.filterText,
                !unreadOnly && styles.filterTextActive,
              ]}
            >
              Tất cả
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setUnreadOnly(true)}
            style={[styles.filter, unreadOnly && styles.filterActive]}
          >
            <Text
              style={[styles.filterText, unreadOnly && styles.filterTextActive]}
            >
              Chưa đọc
            </Text>
          </Pressable>
        </View>
        <View style={styles.list}>
          {visible.map((item) => {
            const unread = item.unread && !read.includes(item.id)
            return (
              <Pressable
                key={item.id}
                onPress={() => setRead((current) => [...current, item.id])}
                style={[styles.item, unread && styles.itemUnread]}
              >
                <View style={styles.icon}>
                  <Ionicons color={colors.primary} name={item.icon} size={21} />
                </View>
                <View style={styles.copy}>
                  <View style={styles.meta}>
                    <Text style={styles.type}>{item.type}</Text>
                    <Text style={styles.time}>{item.time}</Text>
                  </View>
                  <View style={styles.titleRow}>
                    <Text style={styles.title}>{item.title}</Text>
                    {unread ? <View style={styles.dot} /> : null}
                  </View>
                  <Text style={styles.text}>{item.text}</Text>
                </View>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  readAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  readAllText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
  filters: { marginTop: spacing.lg, flexDirection: "row", gap: spacing.sm },
  filter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  filterActive: { backgroundColor: colors.primary },
  filterText: {
    color: colors.mutedForeground,
    fontSize: 12,
    fontWeight: "700",
  },
  filterTextActive: { color: colors.background },
  list: { marginTop: spacing.lg, gap: spacing.sm },
  item: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  itemUnread: { borderColor: "#9bdcf4", backgroundColor: colors.infoLight },
  icon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  copy: { flex: 1 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  type: { color: colors.mutedForeground, fontSize: 9 },
  time: { color: colors.mutedForeground, fontSize: 9 },
  titleRow: {
    marginTop: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  title: { color: colors.staffPrimary, fontSize: 13, fontWeight: "900" },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  text: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 11,
    lineHeight: 17,
  },
})
