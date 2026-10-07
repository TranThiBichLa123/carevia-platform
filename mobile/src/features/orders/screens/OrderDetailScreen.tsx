import { Ionicons } from "@expo/vector-icons"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import StatusChip from "@/components/ui/StatusChip"
import { colors, radius, spacing } from "@/constants/theme"

const tracking = [
  {
    title: "Đang vận chuyển",
    detail: "Kiện hàng đã rời kho phân loại CareVia Hub.",
    time: "09:15 · 12/04",
    active: true,
  },
  {
    title: "Người bán đang chuẩn bị hàng",
    detail: "Đơn hàng đã được xác nhận và đang được đóng gói.",
    time: "08:00 · 11/04",
    active: false,
  },
  {
    title: "Đơn hàng đã đặt",
    detail: "CareVia đã tiếp nhận đơn hàng của bạn.",
    time: "23:45 · 10/04",
    active: false,
  },
]

export default function OrderDetailScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          back
          subtitle="#ORD20260505001"
          title="Chi tiết đơn hàng"
        />

        <Card style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={styles.statusIcon}>
              <Ionicons color={colors.primary} name="car-outline" size={24} />
            </View>
            <View style={styles.statusCopy}>
              <Text style={styles.statusTitle}>Thông tin vận chuyển</Text>
              <Text style={styles.statusText}>Dự kiến nhận: 19 tháng 4</Text>
            </View>
            <StatusChip label="Đang xử lý" tone="warning" />
          </View>
          <View style={styles.progress}>
            {["Đã đặt", "Chuẩn bị", "Đang giao", "Đã nhận"].map(
              (label, index) => (
                <View key={label} style={styles.progressItem}>
                  <View
                    style={[
                      styles.progressDot,
                      index === 0 && styles.progressDotActive,
                    ]}
                  >
                    <Ionicons
                      color={
                        index === 0 ? colors.background : colors.mutedForeground
                      }
                      name={index === 0 ? "checkmark" : "ellipse-outline"}
                      size={14}
                    />
                  </View>
                  <Text style={styles.progressLabel}>{label}</Text>
                </View>
              ),
            )}
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Hành trình đơn hàng</Text>
          <View style={styles.timeline}>
            {tracking.map((item) => (
              <View key={item.title} style={styles.timelineItem}>
                <View
                  style={[
                    styles.timelineDot,
                    item.active && styles.timelineDotActive,
                  ]}
                />
                <View style={styles.timelineCopy}>
                  <Text
                    style={[
                      styles.timelineTitle,
                      item.active && styles.activeText,
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={styles.timelineDetail}>{item.detail}</Text>
                  <Text style={styles.timelineTime}>{item.time}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin giao hàng</Text>
          <InfoRow icon="person-outline" label="Người nhận" value="Bích Là" />
          <InfoRow icon="car-outline" label="Đơn vị vận chuyển" value="GHN" />
          <InfoRow
            icon="location-outline"
            label="Địa chỉ"
            value="Quận 12, Hồ Chí Minh"
          />
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Sản phẩm đã đặt</Text>
          <View style={styles.product}>
            <View style={styles.productIcon}>
              <Ionicons color={colors.primary} name="cube-outline" size={26} />
            </View>
            <View style={styles.productCopy}>
              <Text style={styles.productName}>Mặt Nạ LED 7 Màu Trẻ Hóa</Text>
              <Text style={styles.productMeta}>Chăm sóc da · Số lượng 2</Text>
            </View>
            <Text style={styles.productPrice}>$150.00</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Chi tiết thanh toán</Text>
          <PaymentRow label="Tổng tiền hàng" value="$240.00" />
          <PaymentRow label="Phí vận chuyển" value="$0.00" />
          <PaymentRow label="Thuế (VAT)" value="$19.20" />
          <View style={styles.total}>
            <Text style={styles.totalLabel}>Thành tiền</Text>
            <Text style={styles.totalValue}>$259.20</Text>
          </View>
          <View style={styles.notice}>
            <Ionicons
              color={colors.primary}
              name="shield-checkmark-outline"
              size={18}
            />
            <Text style={styles.noticeText}>
              Hãy kiểm tra kỹ kiện hàng trước khi xác nhận nhận hàng.
            </Text>
          </View>
        </Card>
      </ScrollView>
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

type PaymentRowProps = {
  label: string
  value: string
}

function PaymentRow({ label, value }: PaymentRowProps) {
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
  statusCard: { marginTop: spacing.md },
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
  statusText: { marginTop: 3, color: colors.mutedForeground, fontSize: 11 },
  progress: {
    marginTop: spacing.xl,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressItem: { width: "24%", alignItems: "center", gap: spacing.sm },
  progressDot: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  progressDotActive: { backgroundColor: colors.primary },
  progressLabel: {
    color: colors.mutedForeground,
    fontSize: 9,
    textAlign: "center",
  },
  section: { marginTop: spacing.lg },
  sectionTitle: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  timeline: { marginTop: spacing.lg },
  timelineItem: {
    minHeight: 90,
    flexDirection: "row",
    gap: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
    paddingLeft: spacing.lg,
  },
  timelineDot: {
    position: "absolute",
    left: -6,
    top: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
  },
  timelineDotActive: { backgroundColor: colors.primary },
  timelineCopy: { flex: 1 },
  timelineTitle: {
    color: colors.mutedForeground,
    fontSize: 13,
    fontWeight: "800",
  },
  activeText: { color: colors.primary },
  timelineDetail: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
  },
  timelineTime: { marginTop: spacing.xs, color: colors.primary, fontSize: 10 },
  infoRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  infoLabel: { flex: 1, color: colors.mutedForeground, fontSize: 12 },
  infoValue: {
    maxWidth: "45%",
    color: colors.staffPrimary,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "right",
  },
  product: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  productIcon: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  productCopy: { flex: 1 },
  productName: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  productMeta: { marginTop: 3, color: colors.mutedForeground, fontSize: 10 },
  productPrice: { color: colors.foreground, fontSize: 13, fontWeight: "900" },
  paymentRow: {
    paddingVertical: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  paymentLabel: { color: colors.mutedForeground, fontSize: 13 },
  paymentValue: { color: colors.foreground, fontSize: 13, fontWeight: "700" },
  total: {
    marginTop: spacing.md,
    paddingTop: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  totalValue: { color: colors.primary, fontSize: 22, fontWeight: "900" },
  notice: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  noticeText: {
    flex: 1,
    color: colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
})
