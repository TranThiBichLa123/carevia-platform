import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import RemoteImage from "@/components/ui/RemoteImage"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { formatCurrency } from "@/lib/format"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { cartApi } from "@/services/api/shopping.api"
import type { Cart } from "@/services/api/types"

export default function CartScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const setCartCount = useSession((state) => state.setCartCount)
  const [pending, setPending] = useState<number | null>(null)
  const { data: cart, setData, loading, error, refresh, refreshing } = useApi(
    async () => {
      const result = await cartApi.get()
      setCartCount(result.totalItems)
      return result
    },
    [],
    { enabled: authenticated },
  )

  function applyCart(next: Cart) {
    setData(next)
    setCartCount(next.totalItems)
  }

  async function update(deviceId: number, quantity: number) {
    setPending(deviceId)
    try {
      applyCart(await cartApi.updateQuantity(deviceId, quantity))
    } catch (err) {
      Alert.alert("Không cập nhật được số lượng", getErrorMessage(err))
    } finally {
      setPending(null)
    }
  }

  function remove(deviceId: number, name: string) {
    Alert.alert("Xóa khỏi giỏ hàng?", name, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          setPending(deviceId)
          try {
            applyCart(await cartApi.remove(deviceId))
          } catch (err) {
            Alert.alert("Không xóa được", getErrorMessage(err))
          } finally {
            setPending(null)
          }
        },
      },
    ])
  }

  function clearCart() {
    Alert.alert("Xóa toàn bộ giỏ hàng?", undefined, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa hết",
        style: "destructive",
        onPress: async () => {
          try {
            applyCart(await cartApi.clear())
          } catch (err) {
            Alert.alert("Không xóa được", getErrorMessage(err))
          }
        },
      },
    ])
  }

  const items = cart?.items ?? []
  const savings = items.reduce(
    (sum, item) =>
      sum +
      Math.max(0, (item.originalPrice ?? item.devicePrice) - item.devicePrice) * item.quantity,
    0,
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
          action={
            items.length ? (
              <Pressable hitSlop={8} onPress={clearCart}>
                <Text style={styles.removeText}>Xóa hết</Text>
              </Pressable>
            ) : undefined
          }
          back
          subtitle={`${cart?.totalItems ?? 0} sản phẩm`}
          title="Giỏ hàng"
        />

        {!authenticated ? (
          <LoginRequired description="Đăng nhập để thêm thiết bị vào giỏ và thanh toán." />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !items.length ? (
          <EmptyBlock
            action="Mua sắm ngay"
            description="Hãy chọn thiết bị chăm sóc da phù hợp với bạn."
            icon="bag-outline"
            onPress={() => router.push("/(client)/devices")}
            title="Giỏ hàng đang trống"
          />
        ) : (
          <>
            <Card style={styles.itemsCard}>
              {items.map((item, index) => (
                <View
                  key={item.id}
                  style={[styles.line, index > 0 && styles.lineBorder]}
                >
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/(client)/product-detail",
                        params: { id: item.deviceId },
                      })
                    }
                  >
                    <RemoteImage style={styles.image} uri={item.deviceImage} />
                  </Pressable>
                  <View style={styles.lineCopy}>
                    <Text numberOfLines={2} style={styles.lineName}>
                      {item.deviceName}
                    </Text>
                    <Text style={styles.linePrice}>{formatCurrency(item.devicePrice)}</Text>
                    <Pressable
                      onPress={() => remove(item.deviceId, item.deviceName)}
                      style={styles.remove}
                    >
                      <Ionicons color={colors.danger} name="trash-outline" size={14} />
                      <Text style={styles.removeText}>Xóa</Text>
                    </Pressable>
                  </View>
                  <View style={styles.stepper}>
                    {pending === item.deviceId ? (
                      <ActivityIndicator color={colors.primary} size="small" />
                    ) : (
                      <>
                        <Pressable
                          disabled={item.quantity <= 1}
                          hitSlop={6}
                          onPress={() => update(item.deviceId, item.quantity - 1)}
                        >
                          <Ionicons
                            color={item.quantity <= 1 ? colors.border : colors.staffPrimary}
                            name="remove"
                            size={18}
                          />
                        </Pressable>
                        <Text style={styles.quantity}>{item.quantity}</Text>
                        <Pressable
                          disabled={item.stock != null && item.quantity >= item.stock}
                          hitSlop={6}
                          onPress={() => update(item.deviceId, item.quantity + 1)}
                        >
                          <Ionicons color={colors.staffPrimary} name="add" size={18} />
                        </Pressable>
                      </>
                    )}
                  </View>
                </View>
              ))}
            </Card>

            <Card style={styles.summary}>
              <Text style={styles.summaryTitle}>Tổng giỏ hàng</Text>
              <SummaryRow label="Tạm tính" value={formatCurrency(cart?.totalAmount)} />
              {savings > 0 ? (
                <SummaryRow label="Bạn tiết kiệm" success value={`-${formatCurrency(savings)}`} />
              ) : null}
              <SummaryRow label="Vận chuyển" success value="Miễn phí" />
              <View style={styles.freeShip}>
                <Ionicons color={colors.success} name="gift-outline" size={19} />
                <Text style={styles.freeShipText}>
                  Nhập mã giảm giá ở bước thanh toán
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Tổng cộng</Text>
                <Text style={styles.totalValue}>{formatCurrency(cart?.totalAmount)}</Text>
              </View>
              <Pressable
                onPress={() =>
                  router.push({ pathname: "/(client)/checkout", params: { source: "cart" } })
                }
                style={styles.checkout}
              >
                <Text style={styles.checkoutText}>Tiến hành thanh toán</Text>
                <Ionicons color={colors.background} name="arrow-forward" size={19} />
              </Pressable>
              <Text style={styles.secure}>Thanh toán an toàn qua ZaloPay</Text>
            </Card>
          </>
        )}

        <Pressable
          onPress={() => router.replace("/(client)/(tabs)/home")}
          style={styles.continue}
        >
          <Ionicons color={colors.primary} name="arrow-back" size={18} />
          <Text style={styles.continueText}>Tiếp tục mua sắm</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

function SummaryRow({
  label,
  value,
  success = false,
}: {
  label: string
  value: string
  success?: boolean
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, success && styles.success]}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  itemsCard: { marginTop: spacing.md, paddingVertical: 0 },
  line: {
    minHeight: 132,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  lineBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  image: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  lineCopy: { flex: 1 },
  lineName: {
    color: colors.staffPrimary,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
  },
  linePrice: {
    marginTop: spacing.xs,
    color: colors.foreground,
    fontSize: 14,
    fontWeight: "900",
  },
  remove: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  removeText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  stepper: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  quantity: { minWidth: 18, textAlign: "center" },
  summary: { marginTop: spacing.lg },
  summaryTitle: {
    marginBottom: spacing.md,
    color: colors.staffPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  summaryRow: {
    paddingVertical: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: { color: colors.mutedForeground, fontSize: 14 },
  summaryValue: { color: colors.foreground, fontSize: 14, fontWeight: "700" },
  success: { color: colors.success },
  freeShip: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  freeShipText: {
    flex: 1,
    color: colors.success,
    fontSize: 12,
    fontWeight: "700",
  },
  totalRow: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  totalValue: { color: colors.staffPrimary, fontSize: 21, fontWeight: "900" },
  checkout: {
    height: 54,
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.staffPrimary,
  },
  checkoutText: { color: colors.background, fontSize: 15, fontWeight: "900" },
  secure: {
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: 11,
    textAlign: "center",
  },
  continue: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  continueText: { color: colors.primary, fontSize: 14, fontWeight: "800" },
})
