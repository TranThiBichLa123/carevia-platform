import { Ionicons } from "@expo/vector-icons"
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import { ErrorState, LoadingState, LoginRequired } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { formatCompactCurrency } from "@/lib/format"
import { useSession } from "@/lib/store"
import { bookingApi } from "@/services/api/engagement.api"
import { orderApi } from "@/services/api/shopping.api"
import type { Booking, Order } from "@/services/api/types"

const SPENT_STATUSES = ["PAID", "PROCESSING", "SHIPPING", "COMPLETED"]

function buildStats(orders: Order[], bookings: Booking[]) {
  const paid = orders.filter((order) => SPENT_STATUSES.includes(order.status))
  const totalSpent = paid.reduce((sum, order) => sum + (order.totalAmount || 0), 0)

  const now = new Date()
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    return { key: `${date.getFullYear()}-${date.getMonth()}`, label: `Thg ${date.getMonth() + 1}`, amount: 0 }
  })
  for (const order of paid) {
    const date = new Date(order.createdAt)
    const month = months.find((item) => item.key === `${date.getFullYear()}-${date.getMonth()}`)
    if (month) month.amount += order.totalAmount || 0
  }
  const maxMonth = Math.max(1, ...months.map((item) => item.amount))

  const counter = new Map<string, number>()
  for (const order of paid) {
    for (const item of order.items) {
      counter.set(item.deviceName, (counter.get(item.deviceName) ?? 0) + item.quantity)
    }
  }
  const topDevices = [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)

  return {
    orderCount: orders.length,
    totalSpent,
    average: paid.length ? totalSpent / paid.length : 0,
    months: months.map((item) => ({
      ...item,
      width: `${Math.max(4, Math.round((item.amount / maxMonth) * 100))}%` as const,
    })),
    topDevices,
    bookingTotal: bookings.length,
    bookingDone: bookings.filter((item) => item.status === "COMPLETED").length,
    bookingPending: bookings.filter((item) =>
      ["PENDING_CONFIRM", "CONFIRMED", "CHECKED_IN"].includes(item.status),
    ).length,
  }
}

export default function AnalyticsScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const { data, loading, error, refresh, refreshing } = useApi(
    async () => {
      const [orders, bookings] = await Promise.all([
        orderApi.mine({ size: 200 }),
        bookingApi.mine(undefined, { size: 200 }),
      ])
      return buildStats(orders.items, bookings.items)
    },
    [],
    { enabled: authenticated },
  )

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
        <ScreenHeader back subtitle="Tổng quan hoạt động của bạn" title="Phân tích" />
        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : error || !data ? (
          <ErrorState message={error ?? "Không có dữ liệu"} onRetry={refresh} />
        ) : (
          <>
            <View style={styles.metrics}>
              <Metric icon="cube-outline" label="Đơn hàng" value={String(data.orderCount)} />
              <Metric icon="cash-outline" label="Tổng chi tiêu" value={formatCompactCurrency(data.totalSpent)} />
              <Metric icon="trending-up-outline" label="Trung bình/đơn" value={formatCompactCurrency(data.average)} />
              <Metric icon="calendar-outline" label="Lịch đã đặt" value={String(data.bookingTotal)} />
            </View>

            <Card style={styles.section}>
              <View style={styles.sectionHeading}>
                <Ionicons color={colors.primary} name="bar-chart-outline" size={20} />
                <Text style={styles.sectionTitle}>Chi tiêu 6 tháng gần nhất</Text>
              </View>
              <View style={styles.chart}>
                {data.months.map((item) => (
                  <View key={item.key} style={styles.barRow}>
                    <Text style={styles.month}>{item.label}</Text>
                    <View style={styles.track}>
                      <View style={[styles.bar, { width: item.width }]} />
                    </View>
                    <Text style={styles.amount}>{formatCompactCurrency(item.amount)}</Text>
                  </View>
                ))}
              </View>
            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeading}>
                <Ionicons color={colors.primary} name="trophy-outline" size={20} />
                <Text style={styles.sectionTitle}>Thiết bị mua nhiều nhất</Text>
              </View>
              {data.topDevices.length ? (
                data.topDevices.map(([name, count], index) => (
                  <View key={name} style={styles.ranking}>
                    <View style={styles.rank}>
                      <Text style={styles.rankText}>{index + 1}</Text>
                    </View>
                    <Text numberOfLines={1} style={styles.productName}>
                      {name}
                    </Text>
                    <Text style={styles.count}>{count} cái</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.empty}>Chưa có đơn hàng đã thanh toán.</Text>
              )}
            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeading}>
                <Ionicons color={colors.primary} name="calendar-outline" size={20} />
                <Text style={styles.sectionTitle}>Tổng quan lịch hẹn</Text>
              </View>
              <View style={styles.bookingStats}>
                <BookingStat color={colors.primary} label="Tổng lịch hẹn" value={String(data.bookingTotal)} />
                <BookingStat color={colors.success} label="Đã hoàn thành" value={String(data.bookingDone)} />
                <BookingStat color={colors.warning} label="Đang chờ" value={String(data.bookingPending)} />
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  return (
    <View style={styles.metric}>
      <Ionicons color={colors.primary} name={icon} size={20} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  )
}

function BookingStat({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: string
}) {
  return (
    <View style={[styles.bookingStat, { backgroundColor: `${color}12` }]}>
      <Text style={[styles.bookingValue, { color }]}>{value}</Text>
      <Text style={[styles.bookingLabel, { color }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  empty: { marginTop: spacing.md, color: colors.mutedForeground, fontSize: 13 },
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  metrics: {
    marginTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  metric: {
    width: "47.5%",
    minHeight: 116,
    justifyContent: "center",
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  metricValue: {
    marginTop: spacing.sm,
    color: colors.staffPrimary,
    fontSize: 20,
    fontWeight: "900",
  },
  metricLabel: {
    marginTop: 2,
    color: colors.mutedForeground,
    fontSize: 10,
  },
  section: { marginTop: spacing.lg },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  chart: { marginTop: spacing.xl, gap: spacing.md },
  barRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  month: { width: 42, color: colors.mutedForeground, fontSize: 10 },
  track: {
    flex: 1,
    height: 14,
    overflow: "hidden",
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  bar: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  amount: {
    width: 40,
    color: colors.mutedForeground,
    fontSize: 9,
    textAlign: "right",
  },
  ranking: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rank: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  rankText: { color: colors.primary, fontSize: 11, fontWeight: "900" },
  productName: {
    flex: 1,
    color: colors.staffPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  count: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  bookingStats: {
    marginTop: spacing.lg,
    flexDirection: "row",
    gap: spacing.sm,
  },
  bookingStat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  bookingValue: { fontSize: 20, fontWeight: "900" },
  bookingLabel: { marginTop: spacing.xs, fontSize: 9, fontWeight: "700" },
})
