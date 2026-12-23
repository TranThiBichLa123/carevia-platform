import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import RemoteImage from "@/components/ui/RemoteImage"
import StatusChip from "@/components/ui/StatusChip"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { formatCurrency, formatDateTime, orderStatusMeta } from "@/lib/format"
import { useSession } from "@/lib/store"
import { orderApi } from "@/services/api/shopping.api"
import type { OrderStatus } from "@/services/api/types"

const filters: { label: string; statuses: OrderStatus[] | null }[] = [
  { label: "Tất cả", statuses: null },
  { label: "Chờ thanh toán", statuses: ["PENDING_PAYMENT"] },
  { label: "Đang xử lý", statuses: ["PAID", "PROCESSING", "SHIPPING"] },
  { label: "Hoàn thành", statuses: ["COMPLETED"] },
  { label: "Đã hủy", statuses: ["CANCELLED", "FAILED"] },
]

export default function OrdersScreen() {
  const [filter, setFilter] = useState(filters[0].label)
  const authenticated = useSession((state) => state.status === "authenticated")
  const { data, loading, error, refresh, refreshing } = useApi(
    () => orderApi.mine({ size: 100 }),
    [],
    { enabled: authenticated },
  )

  const statuses = filters.find((item) => item.label === filter)?.statuses
  const orders = (data?.items ?? []).filter(
    (order) => !statuses || statuses.includes(order.status),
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
        <ScreenHeader
          back
          subtitle={`${data?.totalItems ?? 0} đơn hàng`}
          title="Đơn hàng"
        />
        <ScrollView
          contentContainerStyle={styles.filters}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {filters.map((item) => {
            const count = item.statuses
              ? (data?.items ?? []).filter((order) => item.statuses?.includes(order.status)).length
              : data?.items.length ?? 0
            return (
              <Pressable
                key={item.label}
                onPress={() => setFilter(item.label)}
                style={[styles.filter, filter === item.label && styles.filterActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === item.label && styles.filterTextActive,
                  ]}
                >
                  {item.label}
                  {count ? ` (${count})` : ""}
                </Text>
              </Pressable>
            )
          })}
        </ScrollView>

        {!authenticated ? (
          <LoginRequired description="Đăng nhập để theo dõi đơn hàng của bạn." />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !orders.length ? (
          <EmptyBlock
            action="Mua sắm ngay"
            description="Bạn chưa có đơn hàng nào ở mục này."
            icon="cube-outline"
            onPress={() => router.push("/(client)/devices")}
            title="Chưa có đơn hàng"
          />
        ) : (
          <View style={styles.list}>
            {orders.map((order) => {
              const meta = orderStatusMeta[order.status] ?? {
                label: order.status,
                tone: "neutral" as const,
              }
              const first = order.items[0]
              const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0)
              return (
                <Pressable
                  key={order.id}
                  onPress={() =>
                    router.push({ pathname: "/(client)/order-detail", params: { id: order.id } })
                  }
                >
                  <Card>
                    <View style={styles.orderTop}>
                      <View>
                        <Text style={styles.orderId}>#{order.orderCode}</Text>
                        <Text style={styles.orderDate}>{formatDateTime(order.createdAt)}</Text>
                      </View>
                      <StatusChip label={meta.label} tone={meta.tone} />
                    </View>
                    <View style={styles.products}>
                      {first?.deviceImage ? (
                        <RemoteImage style={styles.productIcon} uri={first.deviceImage} />
                      ) : (
                        <View style={styles.productIcon}>
                          <Ionicons color={colors.primary} name="cube-outline" size={24} />
                        </View>
                      )}
                      <View style={styles.productCopy}>
                        <Text numberOfLines={1} style={styles.productName}>
                          {first?.deviceName ?? "Đơn hàng"}
                        </Text>
                        {order.items.length > 1 ? (
                          <Text style={styles.quantity}>
                            và {order.items.length - 1} sản phẩm khác
                          </Text>
                        ) : null}
                        <Text style={styles.quantity}>{totalQuantity} sản phẩm</Text>
                      </View>
                    </View>
                    <View style={styles.orderBottom}>
                      <View>
                        <Text style={styles.totalLabel}>Tổng cộng</Text>
                        <Text style={styles.total}>{formatCurrency(order.totalAmount)}</Text>
                      </View>
                      <View style={styles.detail}>
                        <Text style={styles.detailText}>
                          {order.status === "PENDING_PAYMENT" ? "Thanh toán" : "Xem chi tiết"}
                        </Text>
                        <Ionicons color={colors.primary} name="chevron-forward" size={17} />
                      </View>
                    </View>
                  </Card>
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
  filters: { gap: spacing.sm, paddingVertical: spacing.lg },
  filter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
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
  list: { gap: spacing.md },
  orderTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  orderId: {
    color: colors.primary,
    fontFamily: "monospace",
    fontSize: 13,
    fontWeight: "900",
  },
  orderDate: { marginTop: 3, color: colors.mutedForeground, fontSize: 11 },
  products: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  productIcon: {
    overflow: "hidden",
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  productCopy: { flex: 1 },
  productName: {
    color: colors.staffPrimary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "800",
  },
  quantity: { marginTop: 3, color: colors.mutedForeground, fontSize: 11 },
  orderBottom: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.mutedForeground, fontSize: 10 },
  total: {
    marginTop: 2,
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
  },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  detailText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
})
