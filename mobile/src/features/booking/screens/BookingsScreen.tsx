import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import EmptyState from "@/components/ui/EmptyState"
import StatusChip from "@/components/ui/StatusChip"
import { bookings } from "@/features/booking/booking.mock"
import { colors, radius, shadow, spacing } from "@/constants/theme"

const tabs = ["Tất cả", "Sắp tới", "Hoàn thành", "Đã hủy"]

export default function BookingsScreen() {
  const [tab, setTab] = useState("Tất cả")
  const isEmpty = tab === "Hoàn thành" || tab === "Đã hủy"

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Lịch hẹn của tôi</Text>
        <Text style={styles.subtitle}>Quản lý các buổi trải nghiệm đã đặt</Text>
        <ScrollView
          contentContainerStyle={styles.tabs}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {tabs.map((item) => (
            <Pressable
              key={item}
              onPress={() => setTab(item)}
              style={[styles.tab, tab === item && styles.tabActive]}
            >
              <Text
                style={[styles.tabText, tab === item && styles.tabTextActive]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {isEmpty ? (
          <EmptyState
            action="Đặt lịch ngay"
            description={`Bạn chưa có lịch ${tab.toLowerCase()} nào.`}
            onPress={() => router.push("/(client)/(tabs)/explore")}
            title="Chưa có lịch hẹn"
          />
        ) : (
          <View style={styles.list}>
            {bookings.map((booking, index) => (
              <View key={booking.id} style={styles.card}>
                <Image source={booking.image} style={styles.image} />
                <View style={styles.copy}>
                  <View style={styles.cardTop}>
                    <Text style={styles.code}>MÃ #{booking.id}</Text>
                    <StatusChip
                      label={booking.status}
                      tone={index === 0 ? "neutral" : "info"}
                    />
                  </View>
                  <Text style={styles.name}>{booking.name}</Text>
                  <Info icon="calendar-outline" text={booking.date} />
                  <Info icon="time-outline" text={booking.time} />
                  <Info icon="location-outline" text={booking.location} />
                </View>
                <View style={styles.footer}>
                  <Text style={styles.free}>Phí: MIỄN PHÍ</Text>
                  <Pressable>
                    <Text style={styles.detail}>Xem chi tiết</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Info({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap
  text: string
}) {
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
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  title: {
    marginTop: spacing.md,
    color: colors.staffPrimary,
    fontSize: 24,
    fontWeight: "900",
  },
  subtitle: { marginTop: 3, color: colors.mutedForeground, fontSize: 12 },
  tabs: { gap: spacing.sm, paddingVertical: spacing.lg },
  tab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.mutedForeground, fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: colors.background },
  list: { gap: spacing.lg },
  card: {
    overflow: "hidden",
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  image: { width: "100%", height: 160, backgroundColor: colors.muted },
  copy: { padding: spacing.lg },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  code: { color: colors.mutedForeground, fontSize: 10, fontWeight: "800" },
  name: {
    marginTop: spacing.md,
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
  },
  info: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  infoText: { flex: 1, color: colors.mutedForeground, fontSize: 12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.lg,
    backgroundColor: colors.muted,
  },
  free: { color: colors.primary, fontSize: 11, fontWeight: "900" },
  detail: { color: colors.primary, fontSize: 11, fontWeight: "900" },
})
