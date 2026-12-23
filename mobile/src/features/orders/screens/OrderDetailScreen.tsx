import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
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
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import ReasonModal from "@/components/ui/ReasonModal"
import RemoteImage from "@/components/ui/RemoteImage"
import StatusChip from "@/components/ui/StatusChip"
import { ErrorState, LoadingState, LoginRequired } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  refundStatusMeta,
} from "@/lib/format"
import { startZaloPayment } from "@/lib/payment"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { orderApi, refundApi } from "@/services/api/shopping.api"
import type { OrderStatus } from "@/services/api/types"

const steps = ["Đã đặt", "Đã thanh toán", "Đang giao", "Hoàn thành"]

function stepIndex(status: OrderStatus) {
  switch (status) {
    case "PENDING_PAYMENT":
      return 0
    case "PAID":
    case "PROCESSING":
      return 1
    case "SHIPPING":
      return 2
    case "COMPLETED":
      return 3
    default:
      return -1
  }
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const authenticated = useSession((state) => state.status === "authenticated")
  const [modal, setModal] = useState<"cancel" | "return" | null>(null)
  const [busy, setBusy] = useState<"pay" | "modal" | null>(null)

  const { data, setData, loading, error, refresh, refreshing } = useApi(
    async () => {
      const [order, refunds] = await Promise.all([
        orderApi.get(id),
        refundApi.byOrder(id).catch(() => []),
      ])
      return { order, refunds }
    },
    [id],
    { enabled: authenticated },
  )

  if (!authenticated) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <View style={styles.content}>
          <ScreenHeader back title="Chi tiết đơn hàng" />
        </View>
        <LoginRequired />
      </SafeAreaView>
    )
  }

  if (loading || error || !data) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <View style={styles.content}>
          <ScreenHeader back title="Chi tiết đơn hàng" />
        </View>
        {loading ? (
          <LoadingState />
        ) : (
          <ErrorState message={error ?? "Không tìm thấy đơn hàng."} onRetry={refresh} />
        )}
      </SafeAreaView>
    )
  }

  const { order, refunds } = data
  const meta = orderStatusMeta[order.status] ?? { label: order.status, tone: "neutral" as const }
  const current = stepIndex(order.status)
  const cancelled = order.status === "CANCELLED" || order.status === "FAILED"
  const canCancel = order.status === "PENDING_PAYMENT" || order.status === "PAID"
  const activeRefund = refunds.some(
    (refund) => refund.status !== "FAILED" && refund.status !== "CANCELLED",
  )
  const canReturn = order.status === "COMPLETED" && !activeRefund && !order.refundStatus

  async function pay() {
    setBusy("pay")
    try {
      await startZaloPayment(order.id)
      router.push({ pathname: "/(client)/payment-result", params: { orderId: order.id } })
    } catch (err) {
      Alert.alert("Không mở được ZaloPay", getErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  async function submitReason(reason: string) {
    setBusy("modal")
    try {
      if (modal === "cancel") {
        const updated = await orderApi.cancel(order.id, reason)
        const nextRefunds = await refundApi.byOrder(order.id).catch(() => refunds)
        setData({ order: updated, refunds: nextRefunds })
        Alert.alert(
          "Đã hủy đơn hàng",
          order.status === "PAID" ? "Yêu cầu hoàn tiền đã được tạo tự động." : undefined,
        )
      } else {
        const refund = await refundApi.requestReturn(order.id, reason)
        setData({ order, refunds: [refund, ...refunds] })
        Alert.alert("Đã gửi yêu cầu trả hàng", "CareVia sẽ liên hệ bạn để xử lý.")
      }
      setModal(null)
    } catch (err) {
      Alert.alert("Không thực hiện được", getErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle={`#${order.orderCode}`} title="Chi tiết đơn hàng" />

        <Card style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={styles.statusIcon}>
              <Ionicons
                color={cancelled ? colors.danger : colors.primary}
                name={cancelled ? "close-circle-outline" : "car-outline"}
                size={24}
              />
            </View>
            <View style={styles.statusCopy}>
              <Text style={styles.statusTitle}>Trạng thái đơn hàng</Text>
              <Text style={styles.statusText}>Đặt lúc {formatDateTime(order.createdAt)}</Text>
            </View>
            <StatusChip label={meta.label} tone={meta.tone} />
          </View>
          {cancelled ? (
            <View style={styles.cancelBox}>
              <Text style={styles.cancelText}>
                {order.cancelReason ? `Lý do: ${order.cancelReason}` : "Đơn hàng đã bị hủy."}
              </Text>
            </View>
          ) : (
            <View style={styles.progress}>
              {steps.map((label, index) => {
                const done = index <= current
                return (
                  <View key={label} style={styles.progressItem}>
                    <View style={[styles.progressDot, done && styles.progressDotActive]}>
                      <Ionicons
                        color={done ? colors.background : colors.mutedForeground}
                        name={done ? "checkmark" : "ellipse-outline"}
                        size={14}
                      />
                    </View>
                    <Text style={[styles.progressLabel, done && styles.activeText]}>
                      {label}
                    </Text>
                  </View>
                )
              })}
            </View>
          )}
        </Card>

        {order.status === "PENDING_PAYMENT" || canCancel || canReturn ? (
          <View style={styles.actions}>
            {order.status === "PENDING_PAYMENT" ? (
              <PrimaryButton loading={busy === "pay"} onPress={pay}>
                Thanh toán bằng ZaloPay
              </PrimaryButton>
            ) : null}
            {canCancel ? (
              <PrimaryButton onPress={() => setModal("cancel")} variant="secondary">
                Hủy đơn hàng
              </PrimaryButton>
            ) : null}
            {canReturn ? (
              <PrimaryButton onPress={() => setModal("return")} variant="secondary">
                Yêu cầu trả hàng / hoàn tiền
              </PrimaryButton>
            ) : null}
          </View>
        ) : null}

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>
          <InfoRow
            icon="person-outline"
            label="Người nhận"
            value={order.customerName || "—"}
          />
          {order.customerPhone ? (
            <InfoRow icon="call-outline" label="Điện thoại" value={order.customerPhone} />
          ) : null}
          <InfoRow
            icon="location-outline"
            label="Địa chỉ"
            value={[order.shippingAddress, order.shippingCity].filter(Boolean).join(", ") || "—"}
          />
          {order.customerNote ? (
            <InfoRow icon="document-text-outline" label="Ghi chú" value={order.customerNote} />
          ) : null}
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Sản phẩm đã đặt</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.product}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(client)/product-detail",
                    params: { id: item.deviceId },
                  })
                }
              >
                <RemoteImage style={styles.productImage} uri={item.deviceImage} />
              </Pressable>
              <View style={styles.productCopy}>
                <Text numberOfLines={2} style={styles.productName}>
                  {item.deviceName}
                </Text>
                <Text style={styles.productMeta}>
                  {item.quantity} × {formatCurrency(item.unitPrice)}
                </Text>
                {order.status === "COMPLETED" ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/(client)/write-review",
                        params: { deviceId: item.deviceId, name: item.deviceName },
                      })
                    }
                  >
                    <Text style={styles.link}>Viết đánh giá</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={styles.productPrice}>{formatCurrency(item.subtotal)}</Text>
            </View>
          ))}
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
          <PaymentRow label="Tổng tiền hàng" value={formatCurrency(order.subtotal)} />
          {order.discountAmount ? (
            <PaymentRow
              label={`Giảm giá${order.voucherCode ? ` (${order.voucherCode})` : ""}`}
              value={`-${formatCurrency(order.discountAmount)}`}
            />
          ) : null}
          <PaymentRow label="Phí vận chuyển" value={formatCurrency(order.shippingFee)} />
          {order.taxAmount ? (
            <PaymentRow label="Thuế (VAT)" value={formatCurrency(order.taxAmount)} />
          ) : null}
          <PaymentRow label="Phương thức" value={order.paymentMethod || "ZaloPay"} />
          <View style={styles.total}>
            <Text style={styles.totalLabel}>Thành tiền</Text>
            <Text style={styles.totalValue}>{formatCurrency(order.totalAmount)}</Text>
          </View>
          <View style={styles.notice}>
            <Ionicons color={colors.primary} name="shield-checkmark-outline" size={18} />
            <Text style={styles.noticeText}>
              Hãy kiểm tra kỹ kiện hàng trước khi xác nhận nhận hàng.
            </Text>
          </View>
        </Card>

        {refunds.length ? (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Hoàn tiền / Trả hàng</Text>
            {refunds.map((refund) => {
              const refundMeta = refundStatusMeta[refund.status] ?? {
                label: refund.status,
                tone: "neutral" as const,
              }
              return (
                <View key={refund.id} style={styles.refund}>
                  <View style={styles.refundTop}>
                    <Text style={styles.refundAmount}>{formatCurrency(refund.amount)}</Text>
                    <StatusChip label={refundMeta.label} tone={refundMeta.tone} />
                  </View>
                  {refund.reasonDetail ? (
                    <Text style={styles.productMeta}>{refund.reasonDetail}</Text>
                  ) : null}
                  <Text style={styles.productMeta}>
                    Yêu cầu lúc {formatDateTime(refund.requestedAt)}
                  </Text>
                </View>
              )
            })}
          </Card>
        ) : null}
      </ScrollView>

      <ReasonModal
        confirmLabel={modal === "cancel" ? "Hủy đơn" : "Gửi yêu cầu"}
        description={
          modal === "cancel"
            ? order.status === "PAID"
              ? "Đơn đã thanh toán sẽ được tạo yêu cầu hoàn tiền tự động."
              : "Đơn hàng sẽ bị hủy và không thể khôi phục."
            : "Mô tả vấn đề để CareVia hỗ trợ đổi trả nhanh hơn."
        }
        loading={busy === "modal"}
        onCancel={() => setModal(null)}
        onConfirm={submitReason}
        suggestions={
          modal === "cancel"
            ? ["Đổi ý, không muốn mua nữa", "Muốn đổi sản phẩm khác", "Đặt nhầm số lượng"]
            : ["Sản phẩm lỗi", "Không đúng mô tả", "Giao sai sản phẩm"]
        }
        title={modal === "cancel" ? "Hủy đơn hàng" : "Yêu cầu trả hàng"}
        visible={modal !== null}
      />
    </SafeAreaView>
  )
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons color={colors.primary} name={icon} size={18} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  )
}

function PaymentRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.paymentRow}>
      <Text style={styles.paymentLabel}>{label}</Text>
      <Text style={styles.paymentValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  statusCard: { marginTop: spacing.lg },
  statusTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  statusIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  statusCopy: { flex: 1 },
  statusTitle: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  statusText: { marginTop: 2, color: colors.mutedForeground, fontSize: 12 },
  cancelBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff1f2",
  },
  cancelText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  progress: { marginTop: spacing.xl, flexDirection: "row", justifyContent: "space-between" },
  progressItem: { flex: 1, alignItems: "center", gap: spacing.xs },
  progressDot: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  progressDotActive: { backgroundColor: colors.primary },
  progressLabel: { color: colors.mutedForeground, fontSize: 10, fontWeight: "700", textAlign: "center" },
  activeText: { color: colors.primary },
  actions: { marginTop: spacing.lg, gap: spacing.md },
  section: { marginTop: spacing.lg, gap: spacing.md },
  sectionTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  infoRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  infoIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  infoLabel: { width: 82, color: colors.mutedForeground, fontSize: 12 },
  infoValue: { flex: 1, color: colors.foreground, fontSize: 13, fontWeight: "700", textAlign: "right" },
  product: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  productImage: { width: 60, height: 60, borderRadius: radius.md, backgroundColor: colors.muted },
  productCopy: { flex: 1, gap: 3 },
  productName: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  productMeta: { color: colors.mutedForeground, fontSize: 12 },
  productPrice: { color: colors.danger, fontSize: 13, fontWeight: "900" },
  link: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  paymentRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  paymentLabel: { color: colors.mutedForeground, fontSize: 13 },
  paymentValue: { color: colors.foreground, fontSize: 13, fontWeight: "700" },
  total: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  totalValue: { color: colors.danger, fontSize: 20, fontWeight: "900" },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  noticeText: { flex: 1, color: colors.staffPrimary, fontSize: 12, lineHeight: 18 },
  refund: {
    gap: 4,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  refundTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  refundAmount: { color: colors.foreground, fontSize: 14, fontWeight: "900" },
})
