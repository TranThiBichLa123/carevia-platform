import { Ionicons } from "@expo/vector-icons"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import { colors, radius, spacing } from "@/constants/theme"

const spending = [
  { month: "Thg 12", amount: "0₫", width: "4%" },
  { month: "Thg 1", amount: "0₫", width: "4%" },
  { month: "Thg 2", amount: "9,8tr", width: "20%" },
  { month: "Thg 3", amount: "43,5tr", width: "65%" },
  { month: "Thg 4", amount: "50tr", width: "78%" },
  { month: "Thg 5", amount: "61,9tr", width: "100%" },
] as const

export default function AnalyticsScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          back
          subtitle="Tổng quan hoạt động của bạn"
          title="Phân tích"
        />
        <View style={styles.metrics}>
          <Metric icon="cube-outline" label="Đơn hàng" value="10" />
          <Metric icon="cash-outline" label="Tổng chi tiêu" value="165,2tr" />
          <Metric
            icon="trending-up-outline"
            label="Trung bình/đơn"
            value="16,5tr"
          />
          <Metric icon="calendar-outline" label="Lịch đã đặt" value="6" />
        </View>

        <Card style={styles.section}>
          <View style={styles.sectionHeading}>
            <Ionicons
              color={colors.primary}
              name="bar-chart-outline"
              size={20}
            />
            <Text style={styles.sectionTitle}>Chi tiêu 6 tháng gần nhất</Text>
          </View>
          <View style={styles.chart}>
            {spending.map((item) => (
              <View key={item.month} style={styles.barRow}>
                <Text style={styles.month}>{item.month}</Text>
                <View style={styles.track}>
                  <View style={[styles.bar, { width: item.width }]} />
                </View>
                <Text style={styles.amount}>{item.amount}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeading}>
            <Ionicons color={colors.primary} name="trophy-outline" size={20} />
            <Text style={styles.sectionTitle}>Thiết bị mua nhiều nhất</Text>
          </View>
          {[
            ["1", "Máy Rửa Mặt Sonic Premium", "3"],
            ["2", "Mặt Nạ LED 7 Màu", "3"],
            ["3", "Máy Massage Mặt Cao Cấp", "2"],
            ["4", "Thanh Lăn Age-Stop", "2"],
          ].map(([rank, name, count]) => (
            <View key={rank} style={styles.ranking}>
              <View style={styles.rank}>
                <Text style={styles.rankText}>{rank}</Text>
              </View>
              <Text style={styles.productName}>{name}</Text>
              <Text style={styles.count}>{count} lần</Text>
            </View>
          ))}
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeading}>
            <Ionicons
              color={colors.primary}
              name="calendar-outline"
              size={20}
            />
            <Text style={styles.sectionTitle}>Tổng quan lịch hẹn</Text>
          </View>
          <View style={styles.bookingStats}>
            <BookingStat
              color={colors.primary}
              label="Tổng lịch hẹn"
              value="6"
            />
            <BookingStat
              color={colors.success}
              label="Đã hoàn thành"
              value="3"
            />
            <BookingStat color={colors.warning} label="Chờ xử lý" value="3" />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  )
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
}) {
  return (
    <View style={styles.metric}>
      <Ionicons color={colors.primary} name={icon} size={20} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  )
}

function BookingStat({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: string
}) {
  return (
    <View style={[styles.bookingStat, { backgroundColor: `${color}12` }]}>
      <Text style={[styles.bookingValue, { color }]}>{value}</Text>
      <Text style={[styles.bookingLabel, { color }]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  metrics: {
    marginTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  metric: {
    width: "47.5%",
    minHeight: 116,
    justifyContent: "center",
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  metricValue: {
    marginTop: spacing.sm,
    color: colors.staffPrimary,
    fontSize: 20,
    fontWeight: "900",
  },
  metricLabel: {
    marginTop: 2,
    color: colors.mutedForeground,
    fontSize: 10,
  },
  section: { marginTop: spacing.lg },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  chart: { marginTop: spacing.xl, gap: spacing.md },
  barRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  month: { width: 42, color: colors.mutedForeground, fontSize: 10 },
  track: {
    flex: 1,
    height: 14,
    overflow: "hidden",
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  bar: {
    height: "100%",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  amount: {
    width: 40,
    color: colors.mutedForeground,
    fontSize: 9,
    textAlign: "right",
  },
  ranking: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rank: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  rankText: { color: colors.primary, fontSize: 11, fontWeight: "900" },
  productName: {
    flex: 1,
    color: colors.staffPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  count: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  bookingStats: {
    marginTop: spacing.lg,
    flexDirection: "row",
    gap: spacing.sm,
  },
  bookingStat: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
  },
  bookingValue: { fontSize: 20, fontWeight: "900" },
  bookingLabel: { marginTop: spacing.xs, fontSize: 9, fontWeight: "700" },
})
