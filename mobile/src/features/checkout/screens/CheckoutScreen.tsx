import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import RemoteImage from "@/components/ui/RemoteImage"
import { ErrorState, LoadingState, LoginRequired } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import {
  addressLine,
  estimateVoucherDiscount,
  formatCurrency,
  voucherLabel,
} from "@/lib/format"
import { startZaloPayment } from "@/lib/payment"
import { useSession } from "@/lib/store"
import { accountApi } from "@/services/api/auth.api"
import { deviceApi, voucherApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"
import { cartApi, orderApi } from "@/services/api/shopping.api"
import type { Voucher } from "@/services/api/types"

type Line = {
  deviceId: number
  name: string
  image?: string
  price: number
  quantity: number
}

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ deviceId?: string; quantity?: string }>()
  const buyNow = Boolean(params.deviceId)
  const authenticated = useSession((state) => state.status === "authenticated")
  const setCartCount = useSession((state) => state.setCartCount)

  const [addressId, setAddressId] = useState<number | null>(null)
  const [voucherInput, setVoucherInput] = useState("")
  const [voucher, setVoucher] = useState<Voucher | null>(null)
  const [checkingVoucher, setCheckingVoucher] = useState(false)
  const [voucherError, setVoucherError] = useState<string | null>(null)
  const [note, setNote] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const { data, loading, error, refresh } = useApi(
    async () => {
      const addresses = await accountApi.getAddresses()
      let lines: Line[]
      if (buyNow) {
        const device = await deviceApi.get(params.deviceId as string)
        lines = [
          {
            deviceId: device.id,
            name: device.name,
            image: device.image,
            price: device.price,
            quantity: Math.max(1, Number(params.quantity) || 1),
          },
        ]
      } else {
        const cart = await cartApi.get()
        lines = cart.items.map((item) => ({
          deviceId: item.deviceId,
          name: item.deviceName,
          image: item.deviceImage,
          price: item.devicePrice,
          quantity: item.quantity,
        }))
      }
      return { addresses, lines }
    },
    [params.deviceId, params.quantity],
    { enabled: authenticated },
  )

  const addresses = data?.addresses ?? []
  const lines = data?.lines ?? []

  // Chọn sẵn địa chỉ mặc định
  useEffect(() => {
    if (!addresses.length) return
    if (addressId && addresses.some((item) => item.id === addressId)) return
    setAddressId((addresses.find((item) => item.isDefault) ?? addresses[0]).id)
  }, [addresses, addressId])

  const subtotal = useMemo(
    () => lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    [lines],
  )
  const discount = estimateVoucherDiscount(voucher, subtotal)
  const total = Math.max(0, subtotal - discount)
  const selectedAddress = addresses.find((item) => item.id === addressId)

  async function applyVoucher() {
    const code = voucherInput.trim()
    if (!code) return
    setCheckingVoucher(true)
    setVoucherError(null)
    try {
      const found = await voucherApi.byCode(code)
      const now = Date.now()
      if (
        found.status !== "ACTIVE" ||
        (found.endDate && new Date(found.endDate).getTime() < now) ||
        (found.startDate && new Date(found.startDate).getTime() > now)
      ) {
        throw new Error("Mã giảm giá đã hết hạn hoặc chưa đến thời gian áp dụng.")
      }
      if (found.minOrderValue && subtotal < found.minOrderValue) {
        throw new Error(`Đơn hàng cần tối thiểu ${formatCurrency(found.minOrderValue)}.`)
      }
      setVoucher(found)
    } catch (err) {
      setVoucher(null)
      setVoucherError(getErrorMessage(err, "Mã giảm giá không hợp lệ."))
    } finally {
      setCheckingVoucher(false)
    }
  }

  async function placeOrder() {
    if (!selectedAddress) {
      Alert.alert("Thiếu địa chỉ", "Vui lòng thêm hoặc chọn địa chỉ giao hàng.")
      return
    }
    if (!lines.length) {
      Alert.alert("Không có sản phẩm", "Giỏ hàng của bạn đang trống.")
      return
    }
    setSubmitting(true)
    const payload = {
      items: lines.map((line) => ({ deviceId: line.deviceId, quantity: line.quantity })),
      shippingAddress: [selectedAddress.street, selectedAddress.ward, selectedAddress.district]
        .filter(Boolean)
        .join(", "),
      shippingCity: selectedAddress.city,
      shippingCountry: "Việt Nam",
      paymentMethod: "ZALOPAY",
      voucherCode: voucher?.code,
      customerNote: note.trim() || undefined,
    }

    let orderId: number
    try {
      const order = buyNow
        ? await orderApi.create(payload)
        : await orderApi.createFromCart(payload)
      orderId = order.id
      if (!buyNow) setCartCount(0)
    } catch (err) {
      setSubmitting(false)
      Alert.alert("Không tạo được đơn hàng", getErrorMessage(err))
      return
    }

    try {
      await startZaloPayment(orderId)
      router.replace({ pathname: "/(client)/payment-result", params: { orderId } })
    } catch (err) {
      Alert.alert(
        "Đơn hàng đã được tạo",
        `Chưa mở được cổng thanh toán: ${getErrorMessage(err)}\nBạn có thể thanh toán lại trong chi tiết đơn hàng.`,
      )
      router.replace({ pathname: "/(client)/order-detail", params: { id: orderId } })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle="Bước cuối cùng" title="Thanh toán" />

        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            <Card style={styles.section}>
              <View style={styles.sectionHeading}>
                <Ionicons color={colors.primary} name="location-outline" size={22} />
                <Text style={styles.sectionTitle}>Địa chỉ giao hàng</Text>
              </View>
              {addresses.length ? (
                addresses.map((address) => {
                  const active = address.id === addressId
                  return (
                    <Pressable
                      key={address.id}
                      onPress={() => setAddressId(address.id)}
                      style={[styles.address, active && styles.addressActive]}
                    >
                      <Ionicons
                        color={active ? colors.primary : colors.mutedForeground}
                        name={active ? "radio-button-on" : "radio-button-off"}
                        size={20}
                      />
                      <View style={styles.addressCopy}>
                        <View style={styles.addressTitleRow}>
                          <Text style={styles.addressTitle}>{address.street}</Text>
                          {address.isDefault ? (
                            <Text style={styles.defaultChip}>Mặc định</Text>
                          ) : null}
                        </View>
                        <Text style={styles.addressText}>
                          {[address.ward, address.district, address.city]
                            .filter(Boolean)
                            .join(", ")}
                        </Text>
                      </View>
                    </Pressable>
                  )
                })
              ) : (
                <Text style={styles.addressText}>
                  Bạn chưa có địa chỉ giao hàng nào.
                </Text>
              )}
              <Pressable
                onPress={() => router.push("/(client)/addresses")}
                style={styles.addAddress}
              >
                <Ionicons color={colors.primary} name="add" size={19} />
                <Text style={styles.addAddressText}>
                  {addresses.length ? "Quản lý địa chỉ" : "Thêm địa chỉ mới"}
                </Text>
              </Pressable>
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Sản phẩm ({lines.length})</Text>
              {lines.map((line) => (
                <View key={line.deviceId} style={styles.product}>
                  <RemoteImage style={styles.productImage} uri={line.image} />
                  <View style={styles.productCopy}>
                    <Text numberOfLines={2} style={styles.productName}>
                      {line.name}
                    </Text>
                    <Text style={styles.productMeta}>
                      Số lượng: {line.quantity} × {formatCurrency(line.price)}
                    </Text>
                  </View>
                  <Text style={styles.productPrice}>
                    {formatCurrency(line.price * line.quantity)}
                  </Text>
                </View>
              ))}
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Mã giảm giá</Text>
              {voucher ? (
                <View style={styles.voucher}>
                  <Ionicons color={colors.success} name="pricetag" size={20} />
                  <View style={styles.flex}>
                    <Text style={styles.voucherText}>{voucher.code}</Text>
                    <Text style={styles.voucherHint}>
                      {voucherLabel(voucher)}
                      {discount === 0 ? " · chưa đủ điều kiện" : ""}
                    </Text>
                  </View>
                  <Pressable hitSlop={8} onPress={() => setVoucher(null)}>
                    <Ionicons color={colors.mutedForeground} name="close-circle" size={20} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.voucherRow}>
                  <TextInput
                    autoCapitalize="characters"
                    onChangeText={(value) => {
                      setVoucherInput(value)
                      setVoucherError(null)
                    }}
                    placeholder="Nhập mã voucher"
                    placeholderTextColor={colors.mutedForeground}
                    style={styles.input}
                    value={voucherInput}
                  />
                  <Pressable
                    disabled={checkingVoucher || !voucherInput.trim()}
                    onPress={applyVoucher}
                    style={[styles.applyButton, !voucherInput.trim() && styles.disabled]}
                  >
                    {checkingVoucher ? (
                      <ActivityIndicator color={colors.background} size="small" />
                    ) : (
                      <Text style={styles.applyText}>Áp dụng</Text>
                    )}
                  </Pressable>
                </View>
              )}
              {voucherError ? <Text style={styles.errorText}>{voucherError}</Text> : null}
              <TextInput
                multiline
                onChangeText={setNote}
                placeholder="Ghi chú cho người bán (không bắt buộc)"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, styles.note]}
                value={note}
              />
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
              <View style={styles.payment}>
                <View style={styles.paymentIcon}>
                  <Ionicons color={colors.primary} name="card-outline" size={22} />
                </View>
                <View style={styles.paymentCopy}>
                  <Text style={styles.paymentName}>ZaloPay</Text>
                  <Text style={styles.paymentText}>
                    Ví ZaloPay, thẻ ATM, Visa/Master qua cổng ZaloPay
                  </Text>
                </View>
                <Ionicons color={colors.primary} name="checkmark-circle" size={23} />
              </View>
            </Card>

            <Card style={styles.section}>
              <Text style={styles.sectionTitle}>Tóm tắt đơn hàng</Text>
              <Summary label="Tạm tính" value={formatCurrency(subtotal)} />
              {discount > 0 ? (
                <Summary label="Giảm giá" success value={`-${formatCurrency(discount)}`} />
              ) : null}
              <Summary label="Vận chuyển" success value="Miễn phí" />
              {selectedAddress ? (
                <Text style={styles.shipTo}>Giao đến: {addressLine(selectedAddress)}</Text>
              ) : null}
              <View style={styles.total}>
                <Text style={styles.totalLabel}>Tổng thanh toán</Text>
                <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
              </View>
              <Pressable
                disabled={submitting}
                onPress={placeOrder}
                style={[styles.pay, submitting && styles.disabled]}
              >
                {submitting ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <>
                    <Ionicons color={colors.background} name="lock-closed-outline" size={20} />
                    <Text style={styles.payText}>Đặt hàng & thanh toán ZaloPay</Text>
                  </>
                )}
              </Pressable>
              <Text style={styles.secure}>
                Số tiền cuối cùng do hệ thống CareVia xác nhận khi tạo đơn
              </Text>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Summary({
  label,
  value,
  success = false,
}: {
  label: string
  value: string
  success?: boolean
}) {
  return (
    <View style={styles.summary}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, success && styles.successValue]}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  flex: { flex: 1 },
  section: { marginTop: spacing.lg, gap: spacing.md },
  sectionHeading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sectionTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  address: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  addressActive: { borderColor: colors.primary, backgroundColor: colors.infoLight },
  addressCopy: { flex: 1 },
  addressTitleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  addressTitle: { flexShrink: 1, color: colors.foreground, fontSize: 14, fontWeight: "800" },
  defaultChip: {
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },
  addressText: { marginTop: 3, color: colors.mutedForeground, fontSize: 12, lineHeight: 18 },
  addAddress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  addAddressText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  product: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  productImage: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  productCopy: { flex: 1 },
  productName: { color: colors.foreground, fontSize: 13, fontWeight: "800" },
  productMeta: { marginTop: 4, color: colors.mutedForeground, fontSize: 12 },
  productPrice: { color: colors.danger, fontSize: 13, fontWeight: "900" },
  voucherRow: { flexDirection: "row", gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.foreground,
    fontSize: 14,
  },
  note: { minHeight: 70, paddingTop: spacing.md, textAlignVertical: "top" },
  applyButton: {
    minWidth: 92,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  applyText: { color: colors.background, fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.55 },
  errorText: { color: colors.danger, fontSize: 12 },
  voucher: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  voucherText: { color: colors.success, fontSize: 14, fontWeight: "900" },
  voucherHint: { marginTop: 2, color: colors.foreground, fontSize: 12 },
  payment: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  paymentIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  paymentCopy: { flex: 1 },
  paymentName: { color: colors.staffPrimary, fontSize: 14, fontWeight: "900" },
  paymentText: { marginTop: 2, color: colors.mutedForeground, fontSize: 12 },
  summary: { flexDirection: "row", justifyContent: "space-between" },
  summaryLabel: { color: colors.mutedForeground, fontSize: 14 },
  summaryValue: { color: colors.foreground, fontSize: 14, fontWeight: "700" },
  successValue: { color: colors.success },
  shipTo: { color: colors.mutedForeground, fontSize: 12, lineHeight: 18 },
  total: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  totalValue: { color: colors.danger, fontSize: 22, fontWeight: "900" },
  pay: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  payText: { color: colors.background, fontSize: 15, fontWeight: "900" },
  secure: { color: colors.mutedForeground, fontSize: 11, textAlign: "center" },
})
