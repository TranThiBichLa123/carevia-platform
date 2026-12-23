import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import RemoteImage from "@/components/ui/RemoteImage"
import { ErrorState, LoadingState } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { useApi } from "@/hooks/useApi"
import { formatCurrency, formatDateTime, voucherLabel } from "@/lib/format"
import { requireAuth, useSession } from "@/lib/store"
import { deviceApi, reviewApi, voucherApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"
import { chatApi } from "@/services/api/engagement.api"
import { cartApi } from "@/services/api/shopping.api"

function stripHtml(value?: string) {
  return (value ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [busy, setBusy] = useState<"cart" | "chat" | null>(null)
  const authenticated = useSession((state) => state.status === "authenticated")
  const liked = useSession((state) => state.wishlistIds.includes(Number(id)))
  const toggleWishlist = useSession((state) => state.toggleWishlist)
  const setCartCount = useSession((state) => state.setCartCount)

  const { data, loading, error, refresh, refreshing } = useApi(
    async () => {
      const device = await deviceApi.get(id)
      const [similar, vouchers, reviews, eligibility] = await Promise.all([
        deviceApi.similar(id, 6).catch(() => []),
        voucherApi.forDevice(id).catch(() => []),
        reviewApi.list(id, { size: 5 }).catch(() => null),
        authenticated ? reviewApi.eligibility(id).catch(() => null) : Promise.resolve(null),
      ])
      return { device, similar, vouchers, reviews, eligibility }
    },
    [id, authenticated],
  )

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <LoadingState />
      </SafeAreaView>
    )
  }

  if (error || !data) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <ScreenHeader back title="Chi tiết thiết bị" />
        </View>
        <ErrorState message={error ?? "Không tìm thấy thiết bị."} onRetry={refresh} />
      </SafeAreaView>
    )
  }

  const { device, similar, vouchers, reviews, eligibility } = data
  const images = [device.image, ...(device.images ?? [])].filter(
    (url, index, list): url is string => Boolean(url) && list.indexOf(url) === index,
  )
  const stock = device.stock ?? 0
  const purchasable = device.status !== "OUT_OF_STOCK" && device.status !== "INACTIVE" && stock > 0
  const discount = Math.round(device.discountPercentage ?? 0)
  const description = stripHtml(device.description) || stripHtml(device.content)

  async function onToggleLike() {
    if (!requireAuth()) return
    try {
      await toggleWishlist(device.id)
    } catch (err) {
      Alert.alert("Không cập nhật được", getErrorMessage(err))
    }
  }

  async function addToCart() {
    if (!requireAuth()) return
    setBusy("cart")
    try {
      const cart = await cartApi.add(device.id, quantity)
      setCartCount(cart.totalItems)
      Alert.alert("Đã thêm vào giỏ", `${quantity} × ${device.name}`, [
        { text: "Tiếp tục xem", style: "cancel" },
        { text: "Xem giỏ hàng", onPress: () => router.push("/(client)/cart") },
      ])
    } catch (err) {
      Alert.alert("Không thêm được vào giỏ", getErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  function buyNow() {
    if (!requireAuth()) return
    router.push({
      pathname: "/(client)/checkout",
      params: { deviceId: device.id, quantity },
    })
  }

  async function chatWithBrand() {
    if (!device.brand?.id || !requireAuth()) return
    setBusy("chat")
    try {
      const conversation = await chatApi.open(device.brand.id)
      router.push({
        pathname: "/(client)/conversation",
        params: {
          id: conversation.id,
          title: conversation.brandName ?? device.brand.name,
          shareDeviceId: device.id,
          shareDeviceName: device.name,
        },
      })
    } catch (err) {
      Alert.alert("Không mở được hội thoại", getErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          action={
            <Pressable
              accessibilityLabel="Yêu thích"
              onPress={onToggleLike}
              style={styles.headerAction}
            >
              <Ionicons
                color={liked ? colors.danger : colors.primary}
                name={liked ? "heart" : "heart-outline"}
                size={21}
              />
            </Pressable>
          }
          back
          title="Chi tiết thiết bị"
        />

        <RemoteImage style={styles.image} uri={images[activeImage]} />
        {images.length > 1 ? (
          <ScrollView
            contentContainerStyle={styles.thumbs}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {images.map((url, index) => (
              <Pressable
                key={url}
                onPress={() => setActiveImage(index)}
                style={[styles.thumb, index === activeImage && styles.thumbActive]}
              >
                <RemoteImage style={styles.thumbImage} uri={url} />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.titleRow}>
          <Text style={styles.category}>
            {[device.brand?.name, device.category?.name].filter(Boolean).join(" · ").toUpperCase()}
          </Text>
          <Text style={styles.title}>{device.name}</Text>
          <View style={styles.rating}>
            <Ionicons color={colors.warning} name="star" size={15} />
            <Text style={styles.ratingStrong}>
              {(device.averageRating ?? 0).toFixed(1)}
            </Text>
            <Text style={styles.muted}>
              {device.reviewCount ?? reviews?.totalItems ?? 0} đánh giá · {device.sold ?? 0} đã bán
            </Text>
          </View>
        </View>

        <Card style={styles.priceCard}>
          <View>
            <Text style={styles.price}>{formatCurrency(device.price)}</Text>
            {device.originalPrice && device.originalPrice > device.price ? (
              <Text style={styles.oldPrice}>{formatCurrency(device.originalPrice)}</Text>
            ) : null}
          </View>
          {discount > 0 ? (
            <View style={styles.discount}>
              <Text style={styles.discountText}>-{discount}%</Text>
            </View>
          ) : null}
        </Card>

        {vouchers.length ? (
          <View style={styles.vouchers}>
            {vouchers.slice(0, 3).map((voucher) => (
              <View key={voucher.id} style={styles.voucher}>
                <Ionicons color={colors.success} name="pricetag-outline" size={16} />
                <View style={styles.voucherCopy}>
                  <Text style={styles.voucherCode}>{voucher.code}</Text>
                  <Text style={styles.voucherText}>
                    {voucherLabel(voucher)}
                    {voucher.minOrderValue
                      ? ` · đơn từ ${formatCurrency(voucher.minOrderValue)}`
                      : ""}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.benefits}>
          {[
            ["shield-checkmark-outline", device.origin ? `Xuất xứ ${device.origin}` : "Chính hãng"],
            ["cube-outline", purchasable ? `Còn ${stock} sản phẩm` : "Tạm hết hàng"],
            [
              "ribbon-outline",
              device.warranty?.period ? `Bảo hành ${device.warranty.period} tháng` : "Hỗ trợ bảo hành",
            ],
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
              onPress={() => setQuantity((value) => Math.min(Math.max(stock, 1), value + 1))}
            >
              <Ionicons color={colors.staffPrimary} name="add" size={20} />
            </Pressable>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            disabled={!purchasable || busy === "cart"}
            onPress={addToCart}
            style={[styles.secondaryButton, !purchasable && styles.disabled]}
          >
            <Ionicons color={colors.primary} name="bag-add-outline" size={20} />
            <Text style={styles.secondaryText}>
              {busy === "cart" ? "Đang thêm..." : "Thêm vào giỏ"}
            </Text>
          </Pressable>
          <Pressable
            disabled={!purchasable}
            onPress={buyNow}
            style={[styles.primaryButton, !purchasable && styles.disabled]}
          >
            <Text style={styles.primaryText}>{purchasable ? "Mua ngay" : "Hết hàng"}</Text>
          </Pressable>
        </View>

        {device.isBookingAvailable ? (
          <Pressable
            onPress={() =>
              requireAuth() &&
              router.push({ pathname: "/(client)/book-device", params: { deviceId: device.id } })
            }
            style={styles.bookingButton}
          >
            <Ionicons color={colors.background} name="calendar-outline" size={20} />
            <Text style={styles.bookingText}>
              Đặt lịch trải nghiệm
              {device.bookingPrice ? ` · ${formatCurrency(device.bookingPrice)}` : " miễn phí"}
            </Text>
          </Pressable>
        ) : null}

        {device.brand?.id ? (
          <Pressable
            disabled={busy === "chat"}
            onPress={chatWithBrand}
            style={styles.chatButton}
          >
            <Ionicons color={colors.staffPrimary} name="chatbubbles-outline" size={19} />
            <Text style={styles.chatText}>
              {busy === "chat" ? "Đang mở hội thoại..." : `Chat với ${device.brand.name}`}
            </Text>
          </Pressable>
        ) : null}

        {description ? (
          <Card style={styles.description}>
            <Text style={styles.sectionTitle}>Chi tiết sản phẩm</Text>
            <Text style={styles.body}>{description}</Text>
            {device.skinType ? (
              <View style={styles.bullet}>
                <Ionicons color={colors.success} name="checkmark-circle" size={17} />
                <Text style={styles.bulletText}>Phù hợp: {device.skinType}</Text>
              </View>
            ) : null}
            {device.skinConcerns ? (
              <View style={styles.bullet}>
                <Ionicons color={colors.success} name="checkmark-circle" size={17} />
                <Text style={styles.bulletText}>Giải quyết: {device.skinConcerns}</Text>
              </View>
            ) : null}
          </Card>
        ) : null}

        {device.specifications?.length ? (
          <Card style={styles.description}>
            <Text style={styles.sectionTitle}>Thông số kỹ thuật</Text>
            {device.specifications.map((spec) => (
              <View key={`${spec.label}-${spec.value}`} style={styles.specRow}>
                <Text style={styles.specLabel}>{spec.label}</Text>
                <Text style={styles.specValue}>{spec.value}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <Card style={styles.description}>
          <View style={styles.reviewHeader}>
            <Text style={styles.sectionTitle}>
              Đánh giá ({reviews?.totalItems ?? 0})
            </Text>
            {eligibility?.canReview ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(client)/write-review",
                    params: { deviceId: device.id, name: device.name },
                  })
                }
              >
                <Text style={styles.link}>Viết đánh giá</Text>
              </Pressable>
            ) : null}
          </View>
          {reviews?.items.length ? (
            reviews.items.map((review) => (
              <View key={review.id} style={styles.review}>
                <View style={styles.reviewTop}>
                  <Text style={styles.reviewName}>{review.accountName ?? "Khách hàng"}</Text>
                  <View style={styles.stars}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons
                        color={colors.warning}
                        key={star}
                        name={star <= review.rating ? "star" : "star-outline"}
                        size={12}
                      />
                    ))}
                  </View>
                </View>
                {review.isVerifiedPurchase ? (
                  <Text style={styles.verified}>✓ Đã mua hàng</Text>
                ) : null}
                {review.comment ? <Text style={styles.reviewText}>{review.comment}</Text> : null}
                {review.adminReply ? (
                  <Text style={styles.reply}>Phản hồi từ shop: {review.adminReply}</Text>
                ) : null}
                <Text style={styles.reviewDate}>{formatDateTime(review.createdAt)}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.body}>
              {eligibility?.message || "Chưa có đánh giá nào cho thiết bị này."}
            </Text>
          )}
        </Card>

        {similar.length ? (
          <>
            <Text style={styles.recommendTitle}>Có thể bạn cũng thích</Text>
            <ScrollView
              contentContainerStyle={styles.recommendRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {similar.map((item) => (
                <DeviceCard compact device={item} key={item.id} />
              ))}
            </ScrollView>
          </>
        ) : null}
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
  thumbs: { gap: spacing.sm, paddingTop: spacing.md },
  thumb: {
    width: 58,
    height: 58,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    borderRadius: radius.md,
  },
  thumbActive: { borderColor: colors.primary },
  thumbImage: { width: "100%", height: "100%" },
  titleRow: { marginTop: spacing.xl },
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
  vouchers: { marginTop: spacing.md, gap: spacing.sm },
  voucher: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.success,
    borderRadius: radius.md,
    backgroundColor: colors.successLight,
  },
  voucherCopy: { flex: 1 },
  voucherCode: { color: colors.success, fontSize: 13, fontWeight: "900" },
  voucherText: { marginTop: 2, color: colors.foreground, fontSize: 12 },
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
  disabled: { opacity: 0.5 },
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
  chatButton: {
    height: 48,
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  chatText: { color: colors.staffPrimary, fontSize: 14, fontWeight: "800" },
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
  specRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  specLabel: { flex: 1, color: colors.mutedForeground, fontSize: 13 },
  specValue: { flex: 1, color: colors.foreground, fontSize: 13, fontWeight: "700", textAlign: "right" },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  link: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  review: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reviewTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  reviewName: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  stars: { flexDirection: "row", gap: 2 },
  verified: { marginTop: 3, color: colors.success, fontSize: 11, fontWeight: "700" },
  reviewText: { marginTop: spacing.sm, color: colors.foreground, fontSize: 13, lineHeight: 20 },
  reply: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    color: colors.staffPrimary,
    fontSize: 12,
    lineHeight: 18,
  },
  reviewDate: { marginTop: spacing.xs, color: colors.mutedForeground, fontSize: 11 },
  recommendTitle: {
    marginTop: spacing.xxl,
    color: colors.staffPrimary,
    fontSize: 18,
    fontWeight: "900",
  },
  recommendRow: { gap: spacing.md, paddingVertical: spacing.md },
})
