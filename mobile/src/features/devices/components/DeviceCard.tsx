import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { Alert, Pressable, StyleSheet, Text, View } from "react-native"
import RemoteImage from "@/components/ui/RemoteImage"
import { colors, radius, shadow, spacing } from "@/constants/theme"
import { formatCurrency } from "@/lib/format"
import { requireAuth, useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import type { Device } from "@/services/api/types"

export default function DeviceCard({
  device,
  compact = false,
  fullWidth = false,
}: {
  device: Device
  compact?: boolean
  fullWidth?: boolean
}) {
  const liked = useSession((state) => state.wishlistIds.includes(device.id))
  const toggleWishlist = useSession((state) => state.toggleWishlist)
  const discount = Math.round(device.discountPercentage ?? 0)
  const hasOldPrice =
    device.originalPrice != null && device.originalPrice > device.price

  async function onToggleLike() {
    if (!requireAuth()) return
    try {
      await toggleWishlist(device.id)
    } catch (error) {
      Alert.alert("Không cập nhật được yêu thích", getErrorMessage(error))
    }
  }

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/(client)/product-detail", params: { id: device.id } })
      }
      style={[
        styles.card,
        compact && styles.compactCard,
        fullWidth && styles.fullWidthCard,
      ]}
    >
      <View style={styles.imageWrap}>
        <RemoteImage style={styles.image} uri={device.image} />
        <Pressable
          accessibilityLabel={liked ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
          hitSlop={8}
          onPress={onToggleLike}
          style={styles.heart}
        >
          <Ionicons
            color={liked ? colors.danger : colors.mutedForeground}
            name={liked ? "heart" : "heart-outline"}
            size={18}
          />
        </Pressable>
        {discount > 0 ? (
          <View style={styles.discount}>
            <Text style={styles.discountText}>-{discount}%</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.content}>
        <Text numberOfLines={1} style={styles.category}>
          {device.brand?.name ?? device.category?.name ?? "CareVia"}
        </Text>
        <Text numberOfLines={2} style={styles.name}>
          {device.name}
        </Text>
        {device.averageRating ? (
          <View style={styles.ratingRow}>
            <Ionicons color={colors.warning} name="star" size={12} />
            <Text style={styles.ratingText}>
              {device.averageRating.toFixed(1)} · {device.sold ?? 0} đã bán
            </Text>
          </View>
        ) : null}
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatCurrency(device.price)}</Text>
          {hasOldPrice ? (
            <Text style={styles.oldPrice}>{formatCurrency(device.originalPrice)}</Text>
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
  ratingRow: {
    marginTop: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: { color: colors.mutedForeground, fontSize: 11 },
  priceRow: {
    marginTop: spacing.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing.sm,
  },
  price: { color: colors.danger, fontSize: 15, fontWeight: "900" },
  oldPrice: {
    color: colors.mutedForeground,
    fontSize: 11,
    textDecorationLine: "line-through",
  },
})
