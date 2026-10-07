import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import { assets } from "@/constants/assets"
import { colors, radius, spacing } from "@/constants/theme"

export default function CheckoutScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle="Bước cuối cùng" title="Thanh toán" />

        <Card style={styles.section}>
          <View style={styles.sectionHeading}>
            <Ionicons
              color={colors.primary}
              name="location-outline"
              size={22}
            />
            <Text style={styles.sectionTitle}>Địa chỉ giao hàng</Text>
          </View>
          <View style={styles.successNote}>
            <Ionicons
              color={colors.success}
              name="checkmark-circle"
              size={18}
            />
            <Text style={styles.successText}>
              Địa chỉ mặc định đã được chọn
            </Text>
          </View>
          <Pressable style={styles.address}>
            <Ionicons color={colors.primary} name="radio-button-on" size={20} />
            <View style={styles.addressCopy}>
              <View style={styles.addressTitleRow}>
                <Text style={styles.addressTitle}>KTX Khu A</Text>
                <Text style={styles.defaultChip}>Mặc định</Text>
              </View>
              <Text style={styles.addressText}>
                Phường Linh Xuân, Quận 12, Hồ Chí Minh
              </Text>
            </View>
            <Ionicons
              color={colors.mutedForeground}
              name="pencil-outline"
              size={19}
            />
          </Pressable>
          <Pressable style={styles.addAddress}>
            <Ionicons color={colors.primary} name="add" size={19} />
            <Text style={styles.addAddressText}>Thêm địa chỉ mới</Text>
          </Pressable>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Sản phẩm</Text>
          <View style={styles.product}>
            <Image source={assets.productLed} style={styles.productImage} />
            <View style={styles.productCopy}>
              <Text style={styles.productName}>Mặt Nạ LED 7 Màu Trẻ Hóa</Text>
              <Text style={styles.productMeta}>Số lượng: 2 × $150.00</Text>
            </View>
            <Text style={styles.productPrice}>$300.00</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Phương thức thanh toán</Text>
          <View style={styles.payment}>
            <View style={styles.paymentIcon}>
              <Ionicons color={colors.primary} name="card-outline" size={22} />
            </View>
            <View style={styles.paymentCopy}>
              <Text style={styles.paymentName}>ZaloPay Checkout</Text>
              <Text style={styles.paymentText}>An toàn và được mã hóa</Text>
            </View>
            <Ionicons
              color={colors.primary}
              name="checkmark-circle"
              size={23}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Tóm tắt đơn hàng</Text>
          <Summary label="Tạm tính" value="$300.00" />
          <Summary label="Vận chuyển" success value="Miễn phí" />
          <Summary label="Thuế" value="$24.00" />
          <View style={styles.voucher}>
            <Ionicons color={colors.success} name="gift-outline" size={20} />
            <Text style={styles.voucherText}>Miễn phí vận chuyển</Text>
          </View>
          <View style={styles.total}>
            <Text style={styles.totalLabel}>Tổng thanh toán</Text>
            <Text style={styles.totalValue}>$324.00</Text>
          </View>
          <Pressable
            onPress={() => router.replace("/(client)/orders")}
            style={styles.pay}
          >
            <Ionicons
              color={colors.background}
              name="lock-closed-outline"
              size={20}
            />
            <Text style={styles.payText}>Thanh toán với ZaloPay</Text>
          </Pressable>
          <Text style={styles.secure}>Mã hóa SSL · Hỗ trợ bởi ZaloPay</Text>
        </Card>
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
      <Text style={[styles.summaryValue, success && styles.successValue]}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  section: { marginTop: spacing.lg },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  successNote: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  successText: { color: colors.success, fontSize: 12, fontWeight: "700" },
  address: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  addressCopy: { flex: 1 },
  addressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  addressTitle: { color: colors.staffPrimary, fontSize: 14, fontWeight: "900" },
  defaultChip: {
    color: colors.success,
    fontSize: 10,
    fontWeight: "800",
    backgroundColor: colors.successLight,
  },
  addressText: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  addAddress: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  addAddressText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  product: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  productImage: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  productCopy: { flex: 1 },
  productName: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  productMeta: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 12,
  },
  productPrice: { color: colors.foreground, fontSize: 14, fontWeight: "900" },
  payment: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  paymentIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  paymentCopy: { flex: 1 },
  paymentName: { color: colors.staffPrimary, fontSize: 14, fontWeight: "900" },
  paymentText: { marginTop: 3, color: colors.mutedForeground, fontSize: 11 },
  summary: {
    paddingVertical: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: { color: colors.mutedForeground, fontSize: 14 },
  summaryValue: { color: colors.foreground, fontSize: 14, fontWeight: "700" },
  successValue: { color: colors.success },
  voucher: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  voucherText: { color: colors.success, fontSize: 12, fontWeight: "700" },
  total: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  totalValue: { color: colors.staffPrimary, fontSize: 24, fontWeight: "900" },
  pay: {
    height: 56,
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  payText: { color: colors.background, fontSize: 15, fontWeight: "900" },
  secure: {
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: 11,
    textAlign: "center",
  },
})
