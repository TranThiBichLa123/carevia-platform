import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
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
  bookingStatusMeta,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
} from "@/lib/format"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { bookingApi } from "@/services/api/engagement.api"

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const authenticated = useSession((state) => state.status === "authenticated")
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const { data: booking, setData, loading, error, refresh, refreshing } = useApi(
    () => bookingApi.get(id),
    [id],
    { enabled: authenticated },
  )

  async function cancel(reason: string) {
    if (!booking) return
    setCancelling(true)
    try {
      setData(await bookingApi.cancel(booking.id, reason))
      setCancelOpen(false)
      Alert.alert("Đã hủy lịch hẹn")
    } catch (err) {
      Alert.alert("Không hủy được", getErrorMessage(err))
    } finally {
      setCancelling(false)
    }
  }

  if (!authenticated || loading || error || !booking) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <View style={styles.content}>
          <ScreenHeader back title="Chi tiết lịch hẹn" />
        </View>
        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : (
          <ErrorState message={error ?? "Không tìm thấy lịch hẹn."} onRetry={refresh} />
        )}
      </SafeAreaView>
    )
  }

  const meta = bookingStatusMeta[booking.status] ?? { label: booking.status, tone: "neutral" as const }
  const canCancel = booking.status === "PENDING_CONFIRM" || booking.status === "CONFIRMED"
  const day = booking.appointmentDate ?? booking.session?.sessionDate

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle={`#${booking.bookingCode}`} title="Chi tiết lịch hẹn" />

        <Card style={styles.section}>
          <View style={styles.deviceRow}>
            <RemoteImage style={styles.image} uri={booking.device?.image} />
            <View style={styles.flex}>
              <Text numberOfLines={2} style={styles.name}>
                {booking.device?.name}
              </Text>
              <View style={styles.chip}>
                <StatusChip label={meta.label} tone={meta.tone} />
              </View>
            </View>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Thời gian & địa điểm</Text>
          <Row icon="calendar-outline" label="Ngày" value={formatDate(day)} />
          <Row
            icon="time-outline"
            label="Giờ"
            value={`${formatTime(booking.startTime ?? booking.session?.startTime)} – ${formatTime(booking.endTime ?? booking.session?.endTime)}`}
          />
          <Row
            icon="business-outline"
            label="Chi nhánh"
            value={booking.session?.branchName ?? "Chi nhánh CareVia"}
          />
          {booking.session?.locationDetail ? (
            <Row icon="location-outline" label="Địa chỉ" value={booking.session.locationDetail} />
          ) : null}
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin khác</Text>
          <Row
            icon="cash-outline"
            label="Chi phí"
            value={booking.totalPrice ? formatCurrency(booking.totalPrice) : "Miễn phí"}
          />
          {booking.discountAmount ? (
            <Row
              icon="pricetag-outline"
              label="Giảm giá"
              value={`-${formatCurrency(booking.discountAmount)}${booking.voucherCode ? ` (${booking.voucherCode})` : ""}`}
            />
          ) : null}
          {booking.customerNote ? (
            <Row icon="document-text-outline" label="Ghi chú" value={booking.customerNote} />
          ) : null}
          {booking.staffNote ? (
            <Row icon="chatbox-ellipses-outline" label="Nhân viên" value={booking.staffNote} />
          ) : null}
          {booking.cancelReason ? (
            <Row icon="close-circle-outline" label="Lý do hủy" value={booking.cancelReason} />
          ) : null}
          <Row icon="create-outline" label="Đặt lúc" value={formatDateTime(booking.createdAt)} />
        </Card>

        <View style={styles.notice}>
          <Ionicons color={colors.primary} name="information-circle-outline" size={18} />
          <Text style={styles.noticeText}>
            Vui lòng đến trước 10 phút và xuất trình mã lịch hẹn cho nhân viên để check-in.
          </Text>
        </View>

        <View style={styles.actions}>
          {booking.device?.id ? (
            <PrimaryButton
              onPress={() =>
                router.push({
                  pathname: "/(client)/product-detail",
                  params: { id: booking.device?.id },
                })
              }
              variant="secondary"
            >
              Xem thiết bị
            </PrimaryButton>
          ) : null}
          {canCancel ? (
            <PrimaryButton onPress={() => setCancelOpen(true)} variant="secondary">
              Hủy lịch hẹn
            </PrimaryButton>
          ) : null}
        </View>
      </ScrollView>

      <ReasonModal
        confirmLabel="Hủy lịch"
        loading={cancelling}
        onCancel={() => setCancelOpen(false)}
        onConfirm={cancel}
        suggestions={["Bận việc đột xuất", "Muốn đổi khung giờ khác", "Không còn nhu cầu"]}
        title="Hủy lịch hẹn"
        visible={cancelOpen}
      />
    </SafeAreaView>
  )
}

function Row({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  return (
    <View style={styles.row}>
      <Ionicons color={colors.primary} name={icon} size={18} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  flex: { flex: 1 },
  section: { marginTop: spacing.lg, gap: spacing.md },
  deviceRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  image: { width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.muted },
  name: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  chip: { marginTop: spacing.sm },
  sectionTitle: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  rowLabel: { width: 80, color: colors.mutedForeground, fontSize: 13 },
  rowValue: { flex: 1, color: colors.foreground, fontSize: 13, fontWeight: "700", textAlign: "right" },
  notice: {
    marginTop: spacing.lg,
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  noticeText: { flex: 1, color: colors.staffPrimary, fontSize: 12, lineHeight: 18 },
  actions: { marginTop: spacing.xl, gap: spacing.md },
})
