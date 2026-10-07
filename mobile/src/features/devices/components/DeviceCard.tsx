import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { Image, Pressable, StyleSheet, Text, View } from "react-native"
import { Device } from "@/features/devices/device.mock"
import { colors, radius, shadow, spacing } from "@/constants/theme"

export default function DeviceCard({
  device,
  compact = false,
  fullWidth = false,
}: {
  device: Device
  compact?: boolean
  fullWidth?: boolean
}) {
  return (
    <Pressable
      onPress={() => router.push("/(client)/product-detail")}
      style={[
        styles.card,
        compact && styles.compactCard,
        fullWidth && styles.fullWidthCard,
      ]}
    >
      <View style={styles.imageWrap}>
        <Image resizeMode="cover" source={device.image} style={styles.image} />
        <Pressable accessibilityLabel="Thêm vào yêu thích" style={styles.heart}>
          <Ionicons
            color={colors.mutedForeground}
            name="heart-outline"
            size={18}
          />
        </Pressable>
        {device.discount ? (
          <View style={styles.discount}>
            <Text style={styles.discountText}>{device.discount}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.content}>
        <Text style={styles.category}>{device.category}</Text>
        <Text numberOfLines={2} style={styles.name}>
          {device.name}
        </Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{device.price}</Text>
          {device.oldPrice ? (
            <Text style={styles.oldPrice}>{device.oldPrice}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    width: 220,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  compactCard: { width: 174 },
  fullWidthCard: { width: "100%" },
  imageWrap: { height: 150, backgroundColor: colors.muted },
  image: { width: "100%", height: "100%" },
  heart: {
    position: "absolute",
    left: spacing.sm,
    top: spacing.sm,
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  discount: {
    position: "absolute",
    right: 0,
    top: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomLeftRadius: radius.md,
    backgroundColor: colors.danger,
  },
  discountText: { color: colors.background, fontSize: 12, fontWeight: "900" },
  content: { padding: spacing.md },
  category: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  name: {
    minHeight: 42,
    marginTop: spacing.xs,
    color: colors.staffPrimary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "800",
  },
  priceRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  price: { color: colors.danger, fontSize: 15, fontWeight: "900" },
  oldPrice: {
    color: colors.mutedForeground,
    fontSize: 11,
    textDecorationLine: "line-through",
  },
})
