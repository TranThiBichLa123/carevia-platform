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
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import { assets } from "@/constants/assets"
import { colors, radius, spacing } from "@/constants/theme"

const lines = [
  {
    id: "led",
    name: "Mặt Nạ LED 7 Màu Trẻ Hóa",
    price: 120,
    image: assets.productLed,
  },
  {
    id: "roller",
    name: "Thanh Lăn Xóa Nhăn Age-Stop",
    price: 25,
    image: assets.productRoller,
  },
]

export default function CartScreen() {
  const [quantities, setQuantities] = useState<Record<string, number>>({
    led: 1,
    roller: 1,
  })
  const subtotal = lines.reduce(
    (sum, item) => sum + item.price * quantities[item.id],
    0,
  )
  const tax = subtotal * 0.08

  function update(id: string, delta: number) {
    setQuantities((current) => ({
      ...current,
      [id]: Math.max(1, current[id] + delta),
    }))
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle="2 sản phẩm" title="Giỏ hàng" />

        <Card style={styles.itemsCard}>
          {lines.map((item, index) => (
            <View
              key={item.id}
              style={[styles.line, index > 0 && styles.lineBorder]}
            >
              <Image source={item.image} style={styles.image} />
              <View style={styles.lineCopy}>
                <Text numberOfLines={2} style={styles.lineName}>
                  {item.name}
                </Text>
                <Text style={styles.linePrice}>${item.price.toFixed(2)}</Text>
                <Pressable style={styles.remove}>
                  <Ionicons
                    color={colors.danger}
                    name="trash-outline"
                    size={14}
                  />
                  <Text style={styles.removeText}>Xóa</Text>
                </Pressable>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => update(item.id, -1)}>
                  <Ionicons
                    color={colors.staffPrimary}
                    name="remove"
                    size={18}
                  />
                </Pressable>
                <Text style={styles.quantity}>{quantities[item.id]}</Text>
                <Pressable onPress={() => update(item.id, 1)}>
                  <Ionicons color={colors.staffPrimary} name="add" size={18} />
                </Pressable>
              </View>
            </View>
          ))}
        </Card>

        <Card style={styles.summary}>
          <Text style={styles.summaryTitle}>Tổng giỏ hàng</Text>
          <SummaryRow label="Tạm tính" value={`$${subtotal.toFixed(2)}`} />
          <SummaryRow label="Vận chuyển" success value="Miễn phí" />
          <SummaryRow label="Thuế" value={`$${tax.toFixed(2)}`} />
          <View style={styles.freeShip}>
            <Ionicons color={colors.success} name="gift-outline" size={19} />
            <Text style={styles.freeShipText}>
              Bạn đủ điều kiện miễn phí vận chuyển
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng cộng</Text>
            <Text style={styles.totalValue}>
              ${(subtotal + tax).toFixed(2)}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/(client)/checkout")}
            style={styles.checkout}
          >
            <Text style={styles.checkoutText}>Tiến hành thanh toán</Text>
            <Ionicons
              color={colors.background}
              name="arrow-forward"
              size={19}
            />
          </Pressable>
          <Text style={styles.secure}>Thanh toán an toàn · Mã hóa SSL</Text>
        </Card>

        <Pressable
          onPress={() => router.replace("/(client)/(tabs)/home")}
          style={styles.continue}
        >
          <Ionicons color={colors.primary} name="arrow-back" size={18} />
          <Text style={styles.continueText}>Tiếp tục mua sắm</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

function SummaryRow({
  label,
  value,
  success = false,
}: {
  label: string
  value: string
  success?: boolean
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, success && styles.success]}>
        {value}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  itemsCard: { marginTop: spacing.md, paddingVertical: 0 },
  line: {
    minHeight: 132,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  lineBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  image: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  lineCopy: { flex: 1 },
  lineName: {
    color: colors.staffPrimary,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
  },
  linePrice: {
    marginTop: spacing.xs,
    color: colors.foreground,
    fontSize: 14,
    fontWeight: "900",
  },
  remove: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  removeText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  stepper: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  quantity: { minWidth: 18, textAlign: "center" },
  summary: { marginTop: spacing.lg },
  summaryTitle: {
    marginBottom: spacing.md,
    color: colors.staffPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  summaryRow: {
    paddingVertical: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: { color: colors.mutedForeground, fontSize: 14 },
  summaryValue: { color: colors.foreground, fontSize: 14, fontWeight: "700" },
  success: { color: colors.success },
  freeShip: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  freeShipText: {
    flex: 1,
    color: colors.success,
    fontSize: 12,
    fontWeight: "700",
  },
  totalRow: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  totalValue: { color: colors.staffPrimary, fontSize: 21, fontWeight: "900" },
  checkout: {
    height: 54,
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.staffPrimary,
  },
  checkoutText: { color: colors.background, fontSize: 15, fontWeight: "900" },
  secure: {
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: 11,
    textAlign: "center",
  },
  continue: {
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  continueText: { color: colors.primary, fontSize: 14, fontWeight: "800" },
})
