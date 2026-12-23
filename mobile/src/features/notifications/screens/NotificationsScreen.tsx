import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import FilterChips from "@/components/ui/FilterChips"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { timeAgo } from "@/lib/format"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { notificationApi } from "@/services/api/engagement.api"
import type { AppNotification } from "@/services/api/types"

function iconFor(type: string): keyof typeof Ionicons.glyphMap {
  if (type.startsWith("BOOKING")) return "calendar-outline"
  if (type.startsWith("ORDER")) return "cube-outline"
  if (type.startsWith("PAYMENT")) return "card-outline"
  if (type.startsWith("ACCOUNT")) return "person-circle-outline"
  return "notifications-outline"
}

function typeLabel(type: string) {
  if (type.startsWith("BOOKING")) return "Lịch hẹn"
  if (type.startsWith("ORDER")) return "Đơn hàng"
  if (type.startsWith("PAYMENT")) return "Thanh toán"
  if (type.startsWith("ACCOUNT")) return "Tài khoản"
  return "Hệ thống"
}

export default function NotificationsScreen() {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const authenticated = useSession((state) => state.status === "authenticated")
  const unreadCount = useSession((state) => state.unreadCount)
  const setUnreadCount = useSession((state) => state.setUnreadCount)
  const { data, setData, loading, error, refresh, refreshing } = useApi(
    async () => {
      const [page, count] = await Promise.all([
        notificationApi.list(unreadOnly, { size: 50 }),
        notificationApi.unreadCount().catch(() => undefined),
      ])
      if (count !== undefined) setUnreadCount(count)
      return page.items
    },
    [unreadOnly],
    { enabled: authenticated },
  )
  const items = data ?? []

  function markLocal(id: number | "all") {
    setData(
      items
        .map((item) =>
          id === "all" || item.id === id ? { ...item, status: "READ" as const } : item,
        )
        .filter((item) => !unreadOnly || item.status === "UNREAD"),
    )
  }

  async function open(item: AppNotification) {
    if (item.status === "UNREAD") {
      markLocal(item.id)
      setUnreadCount(unreadCount - 1)
      notificationApi.markRead(item.id).catch(() => undefined)
    }
    const type = (item.referenceType ?? item.notificationType).toUpperCase()
    if (item.referenceId && type.includes("ORDER")) {
      router.push({ pathname: "/(client)/order-detail", params: { id: item.referenceId } })
    } else if (item.referenceId && type.includes("BOOKING")) {
      router.push({ pathname: "/(client)/booking-detail", params: { id: item.referenceId } })
    }
  }

  async function readAll() {
    try {
      await notificationApi.markAllRead()
      markLocal("all")
      setUnreadCount(0)
    } catch (err) {
      Alert.alert("Không cập nhật được", getErrorMessage(err))
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          authenticated ? (
            <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          action={
            authenticated && unreadCount > 0 ? (
              <Pressable onPress={readAll} style={styles.readAll}>
                <Ionicons color={colors.primary} name="checkmark-done" size={18} />
                <Text style={styles.readAllText}>Đọc tất cả</Text>
              </Pressable>
            ) : undefined
          }
          back
          subtitle={unreadCount ? `${unreadCount} thông báo chưa đọc` : "Cập nhật mới nhất từ CareVia"}
          title="Thông báo"
        />
        <FilterChips
          onChange={(value) => setUnreadOnly(value === "unread")}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "unread", label: "Chưa đọc" },
          ]}
          value={unreadOnly ? "unread" : "all"}
        />

        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !items.length ? (
          <EmptyBlock
            description={unreadOnly ? "Bạn đã đọc hết thông báo." : "Chưa có thông báo nào."}
            icon="notifications-off-outline"
            title="Không có thông báo"
          />
        ) : (
          <View style={styles.list}>
            {items.map((item) => {
              const unread = item.status === "UNREAD"
              return (
                <Pressable
                  key={item.id}
                  onPress={() => open(item)}
                  style={[styles.item, unread && styles.itemUnread]}
                >
                  <View style={styles.icon}>
                    <Ionicons
                      color={colors.primary}
                      name={iconFor(item.notificationType)}
                      size={21}
                    />
                  </View>
                  <View style={styles.copy}>
                    <View style={styles.meta}>
                      <Text style={styles.type}>{typeLabel(item.notificationType)}</Text>
                      <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
                    </View>
                    <View style={styles.titleRow}>
                      <Text style={styles.title}>{item.title}</Text>
                      {unread ? <View style={styles.dot} /> : null}
                    </View>
                    <Text style={styles.text}>{item.message}</Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        )}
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
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  readAllText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  list: { gap: spacing.md },
  item: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  itemUnread: { borderColor: colors.primary, backgroundColor: colors.infoLight },
  icon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  copy: { flex: 1, gap: 4 },
  meta: { flexDirection: "row", justifyContent: "space-between" },
  type: { color: colors.primary, fontSize: 11, fontWeight: "800" },
  time: { color: colors.mutedForeground, fontSize: 11 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { flexShrink: 1, color: colors.staffPrimary, fontSize: 14, fontWeight: "900" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  text: { color: colors.mutedForeground, fontSize: 13, lineHeight: 19 },
})
