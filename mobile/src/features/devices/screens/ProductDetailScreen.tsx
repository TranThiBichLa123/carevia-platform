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
import DeviceCard from "@/features/devices/components/DeviceCard"
import { devices } from "@/features/devices/device.mock"
import { colors, radius, spacing } from "@/constants/theme"

export default function ProductDetailScreen() {
  const [quantity, setQuantity] = useState(1)
  const product = devices[0]

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          action={
            <Pressable
              accessibilityLabel="Yêu thích"
              onPress={() => router.push("/(client)/wishlist")}
              style={styles.headerAction}
            >
              <Ionicons color={colors.primary} name="heart-outline" size={21} />
            </Pressable>
          }
          back
          title="Chi tiết thiết bị"
        />

        <Image resizeMode="cover" source={product.image} style={styles.image} />
        <View style={styles.titleRow}>
          <View style={styles.titleCopy}>
            <Text style={styles.category}>CAREVIА PREMIUM</Text>
            <Text style={styles.title}>{product.name}</Text>
            <View style={styles.rating}>
              <Ionicons color={colors.warning} name="star" size={15} />
              <Text style={styles.ratingStrong}>4.8</Text>
              <Text style={styles.muted}>234 đánh giá · 1.250 đã bán</Text>
            </View>
          </View>
        </View>

        <Card style={styles.priceCard}>
          <View>
            <Text style={styles.price}>{product.price}</Text>
            <Text style={styles.oldPrice}>{product.oldPrice}</Text>
          </View>
          <View style={styles.discount}>
            <Text style={styles.discountText}>{product.discount}</Text>
          </View>
        </Card>

        <View style={styles.benefits}>
          {[
            ["shield-checkmark-outline", "Chính hãng"],
            ["car-outline", "Giao nhanh"],
            ["calendar-outline", "Hỗ trợ booking"],
          ].map(([icon, label]) => (
            <View key={label} style={styles.benefit}>
              <Ionicons
                color={colors.primary}
                name={icon as keyof typeof Ionicons.glyphMap}
                size={20}
              />
              <Text style={styles.benefitText}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.quantityRow}>
          <Text style={styles.label}>Số lượng</Text>
          <View style={styles.stepper}>
            <Pressable
              hitSlop={8}
              onPress={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <Ionicons color={colors.staffPrimary} name="remove" size={20} />
            </Pressable>
            <Text style={styles.quantity}>{quantity}</Text>
            <Pressable
              hitSlop={8}
              onPress={() => setQuantity((value) => value + 1)}
            >
              <Ionicons color={colors.staffPrimary} name="add" size={20} />
            </Pressable>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/(client)/cart")}
            style={styles.secondaryButton}
          >
            <Ionicons color={colors.primary} name="bag-add-outline" size={20} />
            <Text style={styles.secondaryText}>Thêm vào giỏ</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(client)/checkout")}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryText}>Mua ngay</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push("/(client)/(tabs)/explore")}
          style={styles.bookingButton}
        >
          <Ionicons
            color={colors.background}
            name="calendar-outline"
            size={20}
          />
          <Text style={styles.bookingText}>Đặt lịch trải nghiệm miễn phí</Text>
        </Pressable>

        <Card style={styles.description}>
          <Text style={styles.sectionTitle}>Chi tiết sản phẩm</Text>
          <Text style={styles.body}>
            Thiết bị chăm sóc da ứng dụng công nghệ sóng âm, làm sạch sâu và dịu
            nhẹ. Thiết kế thông minh, an toàn cho mọi loại da và dễ dàng vệ
            sinh.
          </Text>
          {[
            "Công nghệ tiên tiến, hiệu quả cao",
            "Kết quả rõ rệt sau 2–4 tuần",
            "Bảo hành chính hãng 12 tháng",
          ].map((item) => (
            <View key={item} style={styles.bullet}>
              <Ionicons
                color={colors.success}
                name="checkmark-circle"
                size={17}
              />
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </Card>

        <Text style={styles.recommendTitle}>Có thể bạn cũng thích</Text>
        <ScrollView
          contentContainerStyle={styles.recommendRow}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {devices.slice(1).map((device) => (
            <DeviceCard compact device={device} key={device.id} />
          ))}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  headerAction: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  image: {
    width: "100%",
    height: 340,
    marginTop: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.muted,
  },
  titleRow: { marginTop: spacing.xl },
  titleCopy: { flex: 1 },
  category: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  title: {
    marginTop: spacing.sm,
    color: colors.staffPrimary,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "900",
  },
  rating: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  ratingStrong: { color: colors.foreground, fontSize: 13, fontWeight: "900" },
  muted: { color: colors.mutedForeground, fontSize: 12 },
  priceCard: {
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff1f2",
  },
  price: { color: colors.danger, fontSize: 25, fontWeight: "900" },
  oldPrice: {
    marginTop: 3,
    color: colors.mutedForeground,
    fontSize: 13,
    textDecorationLine: "line-through",
  },
  discount: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.danger,
  },
  discountText: { color: colors.background, fontSize: 12, fontWeight: "900" },
  benefits: { marginTop: spacing.xl, flexDirection: "row", gap: spacing.sm },
  benefit: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  benefitText: {
    color: colors.staffPrimary,
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  quantityRow: {
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  quantity: { minWidth: 20, color: colors.foreground, textAlign: "center" },
  actions: { marginTop: spacing.xl, flexDirection: "row", gap: spacing.md },
  secondaryButton: {
    flex: 1,
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  secondaryText: { color: colors.primary, fontSize: 14, fontWeight: "800" },
  primaryButton: {
    flex: 1,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.danger,
  },
  primaryText: { color: colors.background, fontSize: 14, fontWeight: "900" },
  bookingButton: {
    height: 52,
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  bookingText: { color: colors.background, fontSize: 14, fontWeight: "900" },
  description: { marginTop: spacing.xxl },
  sectionTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  body: {
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: 13,
    lineHeight: 21,
  },
  bullet: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  bulletText: { flex: 1, color: colors.foreground, fontSize: 13 },
  recommendTitle: {
    marginTop: spacing.xxl,
    color: colors.staffPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  recommendRow: { gap: spacing.md, paddingVertical: spacing.md },
})
