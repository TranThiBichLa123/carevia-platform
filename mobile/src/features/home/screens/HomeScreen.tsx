import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import RemoteImage from "@/components/ui/RemoteImage"
import { assets } from "@/constants/assets"
import { colors, radius, spacing, typography } from "@/constants/theme"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { useApi } from "@/hooks/useApi"
import { useSession } from "@/lib/store"
import { deviceApi } from "@/services/api/catalog.api"

const quickLinks = [
  { label: "Đặt lịch trải nghiệm", icon: "calendar-outline", key: "booking" },
  { label: "Mua theo loại da", icon: "sparkles-outline", key: "skin" },
  { label: "Hỗ trợ khách hàng", icon: "chatbubble-ellipses-outline", key: "support" },
] as const

export default function HomeScreen() {
  const user = useSession((state) => state.user)
  const unreadCount = useSession((state) => state.unreadCount)
  const cartCount = useSession((state) => state.cartCount)
  const refreshCounters = useSession((state) => state.refreshCounters)

  const { data, loading, refreshing, refresh, error } = useApi(async () => {
    void refreshCounters()
    const [popular, categories, brands] = await Promise.all([
      deviceApi.popular(8),
      deviceApi.categories().catch(() => []),
      deviceApi.featuredBrands().catch(() => []),
    ])
    return { popular, categories, brands }
  })

  function onQuickLink(key: (typeof quickLinks)[number]["key"]) {
    if (key === "booking") router.push("/(client)/(tabs)/explore")
    else if (key === "support") router.push("/(client)/(tabs)/messages")
    else
      router.push({
        pathname: "/(client)/devices",
        params: user?.skinType
          ? { skinType: user.skinType, title: `Phù hợp da ${user.skinType}` }
          : { title: "Mua theo loại da" },
      })
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={refresh}
            refreshing={refreshing}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.hello}>
              {user ? "Chào mừng trở lại" : "Xin chào"}
            </Text>
            <Text numberOfLines={1} style={styles.name}>
              {user?.fullName || user?.username || "Khách của CareVia"}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <HeaderButton
              icon="heart-outline"
              onPress={() => router.push("/(client)/wishlist")}
            />
            <HeaderButton
              badge={unreadCount}
              icon="notifications-outline"
              onPress={() => router.push("/(client)/notifications")}
            />
            <HeaderButton
              badge={cartCount}
              icon="bag-outline"
              onPress={() => router.push("/(client)/cart")}
            />
          </View>
        </View>

        <Pressable
          onPress={() => router.push({ pathname: "/(client)/devices", params: { focus: "1" } })}
          style={styles.search}
        >
          <Ionicons color={colors.mutedForeground} name="search" size={20} />
          <Text style={styles.searchText}>Tìm thiết bị chăm sóc da...</Text>
        </Pressable>

        <View style={styles.hero}>
          <Image source={assets.homeHero} style={styles.heroImage} />
          <View style={styles.heroOverlay} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>TRẢI NGHIỆM TRƯỚC KHI MUA</Text>
            <Text style={styles.heroTitle}>
              Tìm thiết bị phù hợp với làn da
            </Text>
            <Pressable
              onPress={() => router.push("/(client)/(tabs)/explore")}
              style={styles.heroButton}
            >
              <Text style={styles.heroButtonText}>Đặt lịch ngay</Text>
            </Pressable>
          </View>
        </View>

        <SectionTitle title="Truy cập nhanh" />
        <View style={styles.quickGrid}>
          {quickLinks.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => onQuickLink(item.key)}
              style={styles.quickItem}
            >
              <View style={styles.quickIcon}>
                <Ionicons color={colors.primary} name={item.icon} size={22} />
              </View>
              <Text style={styles.quickText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {Array.isArray(data?.categories) && data.categories.length > 0 ? (
          <>
            <SectionTitle
              action="Tất cả"
              onPress={() => router.push("/(client)/devices")}
              title="Danh mục"
            />
            <ScrollView
              contentContainerStyle={styles.chipRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {data.categories.map((category) => (
                <Pressable
                  key={category.id}
                  onPress={() =>
                    router.push({
                      pathname: "/(client)/devices",
                      params: { categoryId: category.id, title: category.name },
                    })
                  }
                  style={styles.categoryChip}
                >
                  <Ionicons color={colors.primary} name="sparkles-outline" size={16} />
                  <Text style={styles.categoryText}>{category.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        <SectionTitle
          action="Xem tất cả"
          onPress={() => router.push("/(client)/devices")}
          title="Gợi ý cho bạn"
        />
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : error ? (
          <Pressable onPress={refresh} style={styles.errorBox}>
            <Ionicons color={colors.danger} name="cloud-offline-outline" size={20} />
            <Text style={styles.errorText}>{error} Nhấn để thử lại.</Text>
          </Pressable>
        ) : (
          <ScrollView
            contentContainerStyle={styles.horizontal}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            {Array.isArray(data?.popular) &&
              data.popular.map((device) => (
                <DeviceCard compact device={device} key={device.id} />
              ))}
          </ScrollView>
        )}

        {Array.isArray(data?.brands) && data.brands.length > 0 ? (
          <>
            <SectionTitle title="Thương hiệu nổi bật" />
            <ScrollView
              contentContainerStyle={styles.chipRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {data.brands.map((brand) => (
                <Pressable
                  key={brand.id}
                  onPress={() =>
                    router.push({
                      pathname: "/(client)/devices",
                      params: { brandId: brand.id, title: brand.name },
                    })
                  }
                  style={styles.brandCard}
                >
                  <RemoteImage style={styles.brandLogo} uri={brand.image} />
                  <Text numberOfLines={1} style={styles.brandName}>
                    {brand.name}
                  </Text>
                  {brand.maxDiscountPercentage ? (
                    <Text style={styles.brandDeal}>
                      Giảm đến {Math.round(brand.maxDiscountPercentage)}%
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </ScrollView>
          </>
        ) : null}

        <Pressable
          onPress={() => router.push("/(client)/ai-assistant")}
          style={styles.careBanner}
        >
          <View style={styles.careCopy}>
            <Text style={styles.careEyebrow}>CARE VIA AI</Text>
            <Text style={styles.careTitle}>
              Chưa biết thiết bị nào phù hợp?
            </Text>
            <Text style={styles.careText}>
              Trò chuyện với trợ lý AI để nhận gợi ý cá nhân hóa.
            </Text>
          </View>
          <View style={styles.careIcon}>
            <Ionicons color={colors.background} name="sparkles" size={28} />
          </View>
        </Pressable>

        <SectionTitle title="Giải pháp cho từng vấn đề da" />
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/(client)/devices",
              params: { search: "lão hóa", title: "Chống lão hóa" },
            })
          }
          style={styles.solution}
        >
          <Image source={assets.homeFeature} style={styles.solutionImage} />
          <View style={styles.solutionCopy}>
            <Text style={styles.solutionTitle}>Chống lão hóa</Text>
            <Text style={styles.solutionText}>
              Công nghệ chăm sóc chuyên sâu, an toàn tại nhà.
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  )
}

function HeaderButton({
  icon,
  onPress,
  badge = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap
  onPress: () => void
  badge?: number
}) {
  return (
    <Pressable onPress={onPress} style={styles.headerButton}>
      <Ionicons color={colors.staffPrimary} name={icon} size={20} />
      {badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  )
}

function SectionTitle({
  title,
  action,
  onPress,
}: {
  title: string
  action?: string
  onPress?: () => void
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onPress}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  header: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerCopy: { flex: 1, marginRight: spacing.md },
  hello: { color: colors.mutedForeground, fontSize: 12 },
  name: {
    marginTop: 2,
    color: colors.staffPrimary,
    fontSize: typography.heading,
    fontWeight: "900",
  },
  headerActions: { flexDirection: "row", gap: spacing.sm },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  search: {
    height: 50,
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  searchText: { color: colors.mutedForeground, fontSize: 14 },
  hero: {
    height: 210,
    marginTop: spacing.xl,
    overflow: "hidden",
    borderRadius: radius.xl,
    backgroundColor: colors.staffPrimary,
  },
  heroImage: { width: "100%", height: "100%" },
  heroOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(15,23,43,0.52)",
  },
  heroCopy: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    bottom: spacing.xl,
  },
  heroEyebrow: {
    color: colors.primaryLight,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  heroTitle: {
    maxWidth: 260,
    marginTop: spacing.sm,
    color: colors.background,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "900",
  },
  heroButton: {
    alignSelf: "flex-start",
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  heroButtonText: { color: colors.background, fontSize: 12, fontWeight: "800" },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  badgeText: { color: colors.background, fontSize: 10, fontWeight: "900" },
  loader: { marginVertical: spacing.xxl },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: "#fff1f2",
  },
  errorText: { flex: 1, color: colors.danger, fontSize: 12, lineHeight: 18 },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.xs },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  categoryText: { color: colors.staffPrimary, fontSize: 13, fontWeight: "700" },
  brandCard: {
    width: 120,
    alignItems: "center",
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  brandLogo: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  brandName: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  brandDeal: { color: colors.danger, fontSize: 10, fontWeight: "700" },
  sectionHeader: {
    marginTop: spacing.xxl,
    marginBottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { color: colors.staffPrimary, fontSize: 18, fontWeight: "900" },
  sectionAction: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  quickGrid: { flexDirection: "row", gap: spacing.sm },
  quickItem: {
    flex: 1,
    minHeight: 112,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  quickIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  quickText: {
    color: colors.staffPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "800",
    textAlign: "center",
  },
  horizontal: { gap: spacing.md, paddingBottom: spacing.md },
  careBanner: {
    marginTop: spacing.xxl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
  },
  careCopy: { flex: 1 },
  careEyebrow: {
    color: colors.primaryLight,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  careTitle: {
    marginTop: spacing.xs,
    color: colors.background,
    fontSize: 18,
    fontWeight: "900",
  },
  careText: {
    marginTop: spacing.xs,
    color: colors.primaryLight,
    fontSize: 12,
    lineHeight: 17,
  },
  careIcon: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  solution: {
    overflow: "hidden",
    borderRadius: radius.lg,
    backgroundColor: colors.muted,
  },
  solutionImage: { width: "100%", height: 150 },
  solutionCopy: { padding: spacing.lg },
  solutionTitle: {
    color: colors.staffPrimary,
    fontSize: 16,
    fontWeight: "900",
  },
  solutionText: {
    marginTop: spacing.xs,
    color: colors.mutedForeground,
    fontSize: 12,
  },
})
