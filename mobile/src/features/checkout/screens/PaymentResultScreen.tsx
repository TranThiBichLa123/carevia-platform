import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useCallback, useEffect, useRef, useState } from "react"
import { ActivityIndicator, AppState, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { colors, radius, spacing } from "@/constants/theme"
import { startZaloPayment } from "@/lib/payment"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { paymentApi } from "@/services/api/shopping.api"
import type { PaymentVerifyResult } from "@/services/api/types"

const meta: Record<
  PaymentVerifyResult["status"],
  { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string; title: string; text: string }
> = {
  PAID: {
    icon: "checkmark-circle",
    color: colors.success,
    bg: colors.successLight,
    title: "Thanh toán thành công",
    text: "Cảm ơn bạn! Đơn hàng đã được xác nhận và đang được chuẩn bị.",
  },
  PENDING: {
    icon: "time-outline",
    color: colors.warning,
    bg: colors.warningLight,
    title: "Đang chờ thanh toán",
    text: "Hoàn tất thanh toán trên ZaloPay rồi quay lại ứng dụng. Trạng thái sẽ tự cập nhật.",
  },
  NO_TRANSACTION: {
    icon: "alert-circle-outline",
    color: colors.warning,
    bg: colors.warningLight,
    title: "Chưa có giao dịch",
    text: "Chưa tìm thấy giao dịch ZaloPay cho đơn hàng này.",
  },
  FAILED: {
    icon: "close-circle",
    color: colors.danger,
    bg: "#fff1f2",
    title: "Thanh toán thất bại",
    text: "Giao dịch không thành công hoặc đã bị hủy. Bạn có thể thử thanh toán lại.",
  },
  ERROR: {
    icon: "cloud-offline-outline",
    color: colors.danger,
    bg: "#fff1f2",
    title: "Chưa xác minh được",
    text: "Không kiểm tra được trạng thái với ZaloPay. Vui lòng thử lại sau ít phút.",
  },
}

export default function PaymentResultScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>()
  const refreshCounters = useSession((state) => state.refreshCounters)
  const [result, setResult] = useState<PaymentVerifyResult | null>(null)
  const [checking, setChecking] = useState(true)
  const [retrying, setRetrying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const appState = useRef(AppState.currentState)

  const verify = useCallback(async () => {
    if (!orderId) return
    setChecking(true)
    try {
      const next = await paymentApi.verifyZaloPay(orderId)
      setResult(next)
      setError(null)
      if (next.status === "PAID") void refreshCounters()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setChecking(false)
    }
  }, [orderId, refreshCounters])

  useEffect(() => {
    void verify()
    // Kiểm tra lại khi người dùng quay về app từ ZaloPay
    const subscription = AppState.addEventListener("change", (next) => {
      if (appState.current.match(/inactive|background/) && next === "active") {
        void verify()
      }
      appState.current = next
    })
    return () => subscription.remove()
  }, [verify])

  async function retryPayment() {
    if (!orderId) return
    setRetrying(true)
    try {
      await startZaloPayment(Number(orderId))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setRetrying(false)
    }
  }

  const status = result?.status ?? (error ? "ERROR" : "PENDING")
  const view = meta[status]

  return (
    <Screen>
      <View style={styles.container}>
        {checking && !result ? (
          <>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={styles.text}>Đang kiểm tra trạng thái thanh toán...</Text>
          </>
        ) : (
          <>
            <View style={[styles.icon, { backgroundColor: view.bg }]}>
              <Ionicons color={view.color} name={view.icon} size={48} />
            </View>
            <Text style={styles.title}>{view.title}</Text>
            <Text style={styles.text}>{error ?? view.text}</Text>
            <Text style={styles.code}>Mã đơn hàng: #{orderId}</Text>
          </>
        )}

        <View style={styles.actions}>
          {status === "PAID" ? (
            <PrimaryButton
              onPress={() =>
                router.replace({ pathname: "/(client)/order-detail", params: { id: orderId } })
              }
            >
              Xem đơn hàng
            </PrimaryButton>
          ) : (
            <>
              <PrimaryButton loading={checking} onPress={verify}>
                Kiểm tra lại
              </PrimaryButton>
              <PrimaryButton loading={retrying} onPress={retryPayment} variant="secondary">
                Mở lại ZaloPay
              </PrimaryButton>
              <PrimaryButton
                onPress={() =>
                  router.replace({ pathname: "/(client)/order-detail", params: { id: orderId } })
                }
                variant="secondary"
              >
                Xem chi tiết đơn
              </PrimaryButton>
            </>
          )}
          <PrimaryButton
            onPress={() => router.replace("/(client)/(tabs)/home")}
            variant="secondary"
          >
            Về trang chủ
          </PrimaryButton>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md },
  icon: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.xl,
  },
  title: {
    marginTop: spacing.md,
    color: colors.staffPrimary,
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },
  text: {
    maxWidth: 320,
    color: colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  code: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  actions: { width: "100%", marginTop: spacing.xxl, gap: spacing.md },
})
