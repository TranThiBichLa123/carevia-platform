import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import FilterChips from "@/components/ui/FilterChips"
import RemoteImage from "@/components/ui/RemoteImage"
import StatusChip from "@/components/ui/StatusChip"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, shadow, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { bookingStatusMeta, formatCurrency, formatDate, formatTime } from "@/lib/format"
import { useSession } from "@/lib/store"
import { bookingApi } from "@/services/api/engagement.api"
import type { BookingStatus } from "@/services/api/types"

const tabs: { value: string; label: string; statuses: BookingStatus[] | null }[] = [
  { value: "all", label: "Tất cả", statuses: null },
  { value: "upcoming", label: "Sắp tới", statuses: ["PENDING_CONFIRM", "CONFIRMED", "CHECKED_IN"] },
  { value: "done", label: "Hoàn thành", statuses: ["COMPLETED"] },
  { value: "cancelled", label: "Đã hủy", statuses: ["CANCELLED", "NO_SHOW", "EXPIRED"] },
]

export default function BookingsScreen() {
  const [tab, setTab] = useState("all")
  const authenticated = useSession((state) => state.status === "authenticated")
  const { data, loading, error, refresh, refreshing } = useApi(
    () => bookingApi.mine(undefined, { size: 100 }),
    [],
    { enabled: authenticated },
  )

  const statuses = tabs.find((item) => item.value === tab)?.statuses
  const bookings = (data?.items ?? []).filter(
    (booking) => !statuses || statuses.includes(booking.status),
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
        <Text style={styles.title}>Lịch hẹn của tôi</Text>
        <Text style={styles.subtitle}>Quản lý các buổi trải nghiệm đã đặt</Text>
        <FilterChips onChange={setTab} options={tabs} value={tab} />

        {!authenticated ? (
          <LoginRequired description="Đăng nhập để đặt và theo dõi lịch trải nghiệm." />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !bookings.length ? (
          <EmptyBlock
            action="Đặt lịch ngay"
            description="Bạn chưa có lịch hẹn nào ở mục này."
            icon="calendar-outline"
            onPress={() => router.push("/(client)/(tabs)/explore")}
            title="Chưa có lịch hẹn"
          />
        ) : (
          <View style={styles.list}>
            {bookings.map((booking) => {
              const meta = bookingStatusMeta[booking.status] ?? {
                label: booking.status,
                tone: "neutral" as const,
              }
              const day = booking.appointmentDate ?? booking.session?.sessionDate
              return (
                <Pressable
                  key={booking.id}
                  onPress={() =>
                    router.push({ pathname: "/(client)/booking-detail", params: { id: booking.id } })
                  }
                  style={styles.card}
                >
                  <RemoteImage style={styles.image} uri={booking.device?.image} />
                  <View style={styles.copy}>
                    <View style={styles.cardTop}>
                      <Text style={styles.code}>#{booking.bookingCode}</Text>
                      <StatusChip label={meta.label} tone={meta.tone} />
                    </View>
                    <Text numberOfLines={2} style={styles.name}>
                      {booking.device?.name ?? "Buổi trải nghiệm"}
                    </Text>
                    <Info icon="calendar-outline" text={formatDate(day)} />
                    <Info
                      icon="time-outline"
                      text={`${formatTime(booking.startTime ?? booking.session?.startTime)} – ${formatTime(booking.endTime ?? booking.session?.endTime)}`}
                    />
                    <Info
                      icon="location-outline"
                      text={
                        [booking.session?.branchName, booking.session?.locationDetail]
                          .filter(Boolean)
                          .join(" · ") || "Chi nhánh CareVia"
                      }
                    />
                  </View>
                  <View style={styles.footer}>
                    <Text style={styles.free}>
                      Phí: {booking.totalPrice ? formatCurrency(booking.totalPrice) : "MIỄN PHÍ"}
                    </Text>
                    <Text style={styles.detail}>Xem chi tiết</Text>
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

function Info({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.info}>
      <Ionicons color={colors.primary} name={icon} size={15} />
      <Text numberOfLines={1} style={styles.infoText}>
        {text}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  title: { marginTop: spacing.lg, color: colors.staffPrimary, fontSize: 26, fontWeight: "900" },
  subtitle: { marginTop: 4, color: colors.mutedForeground, fontSize: 13 },
  list: { gap: spacing.lg },
  card: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  image: { width: "100%", height: 150, backgroundColor: colors.muted },
  copy: { gap: 6, padding: spacing.lg },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  code: { color: colors.primary, fontSize: 12, fontWeight: "900" },
  name: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  info: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  infoText: { flex: 1, color: colors.foreground, fontSize: 13 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  free: { color: colors.success, fontSize: 13, fontWeight: "800" },
  detail: { color: colors.primary, fontSize: 13, fontWeight: "800" },
})
