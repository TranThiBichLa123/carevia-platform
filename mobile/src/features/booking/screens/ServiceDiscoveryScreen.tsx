import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useEffect, useState } from "react"
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import FilterChips from "@/components/ui/FilterChips"
import RemoteImage from "@/components/ui/RemoteImage"
import { EmptyBlock, ErrorState, LoadingState } from "@/components/ui/StateViews"
import { colors, radius, shadow, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { formatCurrency } from "@/lib/format"
import { requireAuth } from "@/lib/store"
import { deviceApi } from "@/services/api/catalog.api"

export default function ServiceDiscoveryScreen() {
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [categoryId, setCategoryId] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400)
    return () => clearTimeout(timer)
  }, [search])

  const categories = useApi(() => deviceApi.categories())
  const { data, loading, error, refresh, refreshing } = useApi(
    () =>
      deviceApi.list({
        bookingAvailable: true,
        search: query || undefined,
        categoryId: categoryId || undefined,
        size: 30,
        sort: "createdAt,desc",
      }),
    [query, categoryId],
  )
  const devices = data?.items ?? []

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          subtitle="Trải nghiệm thiết bị tại chi nhánh trước khi mua"
          title="Đặt lịch trải nghiệm"
        />
        <View style={styles.search}>
          <Ionicons color={colors.mutedForeground} name="search" size={20} />
          <TextInput
            onChangeText={setSearch}
            placeholder="Tìm thiết bị muốn trải nghiệm..."
            placeholderTextColor={colors.mutedForeground}
            style={styles.searchInput}
            value={search}
          />
          <Pressable
            onPress={() => router.push("/(client)/(tabs)/bookings")}
            style={styles.filterButton}
          >
            <Ionicons color={colors.background} name="calendar" size={19} />
          </Pressable>
        </View>
        <FilterChips
          onChange={setCategoryId}
          options={[
            { value: 0, label: "Tất cả" },
            ...(categories.data ?? []).map((item) => ({ value: item.id, label: item.name })),
          ]}
          value={categoryId}
        />
        <Text style={styles.resultText}>
          {loading ? "Đang tải..." : `Tìm thấy ${data?.totalItems ?? 0} thiết bị có thể đặt lịch`}
        </Text>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !devices.length ? (
          <EmptyBlock
            description="Hiện chưa có thiết bị nào mở lịch trải nghiệm phù hợp."
            icon="calendar-outline"
            title="Không có lịch trải nghiệm"
          />
        ) : (
          <View style={styles.list}>
            {devices.map((device) => (
              <Pressable
                key={device.id}
                onPress={() =>
                  router.push({ pathname: "/(client)/product-detail", params: { id: device.id } })
                }
                style={styles.card}
              >
                <RemoteImage style={styles.image} uri={device.image} />
                <View style={styles.cardContent}>
                  <Text style={styles.category}>
                    {[device.brand?.name, device.category?.name].filter(Boolean).join(" · ")}
                  </Text>
                  <Text numberOfLines={2} style={styles.name}>
                    {device.name}
                  </Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>
                      {device.bookingPrice ? formatCurrency(device.bookingPrice) : "Miễn phí"}
                    </Text>
                    <Text style={styles.priceHint}>/ buổi trải nghiệm</Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      requireAuth() &&
                      router.push({
                        pathname: "/(client)/book-device",
                        params: { deviceId: device.id },
                      })
                    }
                    style={styles.book}
                  >
                    <Ionicons color={colors.background} name="calendar-outline" size={18} />
                    <Text style={styles.bookText}>Chọn lịch trải nghiệm</Text>
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  search: {
    height: 52,
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchInput: { flex: 1, color: colors.foreground, fontSize: 14 },
  filterButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  resultText: { marginBottom: spacing.md, color: colors.mutedForeground, fontSize: 13 },
  list: { gap: spacing.lg },
  card: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  image: { width: "100%", height: 180, backgroundColor: colors.muted },
  cardContent: { padding: spacing.lg, gap: spacing.sm },
  category: { color: colors.primary, fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  name: { color: colors.staffPrimary, fontSize: 17, lineHeight: 23, fontWeight: "900" },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs },
  price: { color: colors.danger, fontSize: 18, fontWeight: "900" },
  priceHint: { color: colors.mutedForeground, fontSize: 12 },
  book: {
    height: 48,
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  bookText: { color: colors.background, fontSize: 14, fontWeight: "800" },
})
