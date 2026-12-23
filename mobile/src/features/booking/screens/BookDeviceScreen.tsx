import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import RemoteImage from "@/components/ui/RemoteImage"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatWeekday,
  todayIso,
} from "@/lib/format"
import { useSession } from "@/lib/store"
import { deviceApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"
import { bookingApi } from "@/services/api/engagement.api"
import type { Session } from "@/services/api/types"

export default function BookDeviceScreen() {
  const { deviceId } = useLocalSearchParams<{ deviceId: string }>()
  const authenticated = useSession((state) => state.status === "authenticated")
  const [date, setDate] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<number | null>(null)
  const [note, setNote] = useState("")
  const [voucherCode, setVoucherCode] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const { data, loading, error, refresh } = useApi(
    async () => {
      const [device, sessions] = await Promise.all([
        deviceApi.get(deviceId),
        bookingApi.availableSessions(deviceId, todayIso()),
      ])
      return { device, sessions }
    },
    [deviceId],
    { enabled: authenticated },
  )

  const byDate = useMemo(() => {
    const groups = new Map<string, Session[]>()
    for (const session of data?.sessions ?? []) {
      if ((session.availableSlots ?? 1) <= 0) continue
      const list = groups.get(session.sessionDate) ?? []
      list.push(session)
      groups.set(session.sessionDate, list)
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, list]) => [day, list.sort((a, b) => a.startTime.localeCompare(b.startTime))] as const)
  }, [data?.sessions])

  useEffect(() => {
    if (!date && byDate.length) setDate(byDate[0][0])
  }, [byDate, date])

  const sessions = byDate.find(([day]) => day === date)?.[1] ?? []
  const selected = data?.sessions.find((session) => session.id === sessionId)
  const price = selected?.pricePerSlot ?? data?.device.bookingPrice ?? 0

  async function submit() {
    if (!selected || !data) return
    setSubmitting(true)
    try {
      const booking = await bookingApi.create({
        sessionId: selected.id,
        deviceId: data.device.id,
        customerNote: note.trim() || undefined,
        voucherCode: voucherCode.trim().toUpperCase() || undefined,
      })
      Alert.alert(
        "Đặt lịch thành công",
        `Mã lịch hẹn ${booking.bookingCode}. CareVia sẽ xác nhận trong thời gian sớm nhất.`,
      )
      router.replace({ pathname: "/(client)/booking-detail", params: { id: booking.id } })
    } catch (err) {
      Alert.alert("Không đặt được lịch", getErrorMessage(err))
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
        <ScreenHeader back subtitle="Chọn ngày và khung giờ phù hợp" title="Đặt lịch trải nghiệm" />
        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : error || !data ? (
          <ErrorState message={error ?? "Không tải được lịch."} onRetry={refresh} />
        ) : (
          <>
            <Card style={styles.device}>
              <RemoteImage style={styles.deviceImage} uri={data.device.image} />
              <View style={styles.flex}>
                <Text style={styles.brand}>{data.device.brand?.name}</Text>
                <Text numberOfLines={2} style={styles.deviceName}>
                  {data.device.name}
                </Text>
                <Text style={styles.devicePrice}>
                  {data.device.bookingPrice
                    ? `${formatCurrency(data.device.bookingPrice)} / buổi`
                    : "Trải nghiệm miễn phí"}
                </Text>
              </View>
            </Card>

            {!byDate.length ? (
              <View style={styles.section}>
                <EmptyBlock
                  description="Thiết bị này chưa mở khung giờ trải nghiệm mới. Hãy quay lại sau hoặc nhắn tin cho shop."
                  icon="calendar-clear-outline"
                  title="Chưa có lịch trống"
                />
              </View>
            ) : (
              <>
                <Text style={styles.sectionTitle}>Chọn ngày</Text>
                <ScrollView
                  contentContainerStyle={styles.dates}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                >
                  {byDate.map(([day, list]) => {
                    const active = day === date
                    return (
                      <Pressable
                        key={day}
                        onPress={() => {
                          setDate(day)
                          setSessionId(null)
                        }}
                        style={[styles.date, active && styles.dateActive]}
                      >
                        <Text style={[styles.weekday, active && styles.activeText]}>
                          {formatWeekday(day)}
                        </Text>
                        <Text style={[styles.day, active && styles.activeText]}>
                          {day.slice(8, 10)}/{day.slice(5, 7)}
                        </Text>
                        <Text style={[styles.slots, active && styles.activeText]}>
                          {list.length} khung
                        </Text>
                      </Pressable>
                    )
                  })}
                </ScrollView>

                <Text style={styles.sectionTitle}>Khung giờ · {formatDate(date)}</Text>
                <View style={styles.sessions}>
                  {sessions.map((session) => {
                    const active = session.id === sessionId
                    return (
                      <Pressable
                        key={session.id}
                        onPress={() => setSessionId(session.id)}
                        style={[styles.session, active && styles.sessionActive]}
                      >
                        <Text style={[styles.time, active && styles.activeText]}>
                          {formatTime(session.startTime)} – {formatTime(session.endTime)}
                        </Text>
                        <Text numberOfLines={1} style={[styles.branch, active && styles.activeText]}>
                          {session.branchName ?? "Chi nhánh CareVia"}
                        </Text>
                        <Text style={[styles.slots, active && styles.activeText]}>
                          Còn {session.availableSlots ?? "?"} chỗ
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>

                {selected ? (
                  <Card style={styles.section}>
                    <Text style={styles.cardTitle}>Thông tin lịch hẹn</Text>
                    <Info icon="calendar-outline" text={`${formatDate(selected.sessionDate)} · ${formatTime(selected.startTime)} – ${formatTime(selected.endTime)}`} />
                    <Info
                      icon="location-outline"
                      text={[selected.branchName, selected.locationDetail].filter(Boolean).join(" · ") || "Chi nhánh CareVia"}
                    />
                    {selected.staffName ? (
                      <Info icon="person-outline" text={`Chuyên viên: ${selected.staffName}`} />
                    ) : null}
                    <TextInput
                      autoCapitalize="characters"
                      onChangeText={setVoucherCode}
                      placeholder="Mã giảm giá (không bắt buộc)"
                      placeholderTextColor={colors.mutedForeground}
                      style={styles.input}
                      value={voucherCode}
                    />
                    <TextInput
                      multiline
                      onChangeText={setNote}
                      placeholder="Ghi chú: tình trạng da, mong muốn tư vấn..."
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.input, styles.note]}
                      value={note}
                    />
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Phí trải nghiệm</Text>
                      <Text style={styles.totalValue}>
                        {price ? formatCurrency(price) : "Miễn phí"}
                      </Text>
                    </View>
                  </Card>
                ) : null}

                <View style={styles.submit}>
                  <PrimaryButton disabled={!selected} loading={submitting} onPress={submit}>
                    {selected ? "Xác nhận đặt lịch" : "Chọn khung giờ để tiếp tục"}
                  </PrimaryButton>
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Info({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.info}>
      <Ionicons color={colors.primary} name={icon} size={17} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  flex: { flex: 1 },
  device: { marginTop: spacing.lg, flexDirection: "row", alignItems: "center", gap: spacing.md },
  deviceImage: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.muted },
  brand: { color: colors.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  deviceName: { marginTop: 2, color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  devicePrice: { marginTop: 4, color: colors.danger, fontSize: 13, fontWeight: "800" },
  section: { marginTop: spacing.lg, gap: spacing.md },
  sectionTitle: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
  },
  dates: { gap: spacing.sm },
  date: {
    width: 74,
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  dateActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  weekday: { color: colors.mutedForeground, fontSize: 11, fontWeight: "700" },
  day: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  slots: { color: colors.mutedForeground, fontSize: 10 },
  activeText: { color: colors.background },
  sessions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  session: {
    width: "48%",
    gap: 2,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  sessionActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  time: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  branch: { color: colors.foreground, fontSize: 12 },
  cardTitle: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  info: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  infoText: { flex: 1, color: colors.foreground, fontSize: 13, lineHeight: 19 },
  input: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.foreground,
    fontSize: 14,
  },
  note: { minHeight: 80, paddingTop: spacing.md, textAlignVertical: "top" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  totalValue: { color: colors.danger, fontSize: 16, fontWeight: "900" },
  submit: { marginTop: spacing.xl },
})
