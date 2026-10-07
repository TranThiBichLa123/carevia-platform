import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import StatusChip from "@/components/ui/StatusChip"
import { orders } from "@/features/orders/order.mock"
import { colors, radius, spacing } from "@/constants/theme"

const filters = ["Tất cả", "Chờ thanh toán", "Đang xử lý", "Hoàn thành"]

export default function OrdersScreen() {
  const [filter, setFilter] = useState("Tất cả")

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          back
          subtitle={`${orders.length} đơn hàng`}
          title="Đơn hàng"
        />
        <ScrollView
          contentContainerStyle={styles.filters}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {filters.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[styles.filter, filter === item && styles.filterActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.list}>
          {orders.map((order) => (
            <Card key={order.id}>
              <View style={styles.orderTop}>
                <View>
                  <Text style={styles.orderId}>#{order.id}</Text>
                  <Text style={styles.orderDate}>{order.date}</Text>
                </View>
                <StatusChip label={order.status} tone={order.tone} />
              </View>
              <View style={styles.products}>
                <View style={styles.productIcon}>
                  <Ionicons
                    color={colors.primary}
                    name="cube-outline"
                    size={24}
                  />
                </View>
                <View style={styles.productCopy}>
                  {order.items.map((item) => (
                    <Text key={item} style={styles.productName}>
                      {item}
                    </Text>
                  ))}
                  <Text style={styles.quantity}>
                    {order.items.length} sản phẩm
                  </Text>
                </View>
              </View>
              <View style={styles.orderBottom}>
                <View>
                  <Text style={styles.totalLabel}>Tổng cộng</Text>
                  <Text style={styles.total}>{order.total}</Text>
                </View>
                <Pressable
                  onPress={() => router.push("/(client)/order-detail")}
                  style={styles.detail}
                >
                  <Text style={styles.detailText}>Xem chi tiết</Text>
                  <Ionicons
                    color={colors.primary}
                    name="chevron-forward"
                    size={17}
                  />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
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
