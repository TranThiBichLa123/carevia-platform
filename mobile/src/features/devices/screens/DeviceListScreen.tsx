import { Ionicons } from "@expo/vector-icons"
import { useLocalSearchParams } from "expo-router"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import FilterChips from "@/components/ui/FilterChips"
import { EmptyBlock, ErrorState } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { deviceApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"
import type { Category, Device } from "@/services/api/types"

const sorts = [
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "averageRating,desc", label: "Đánh giá cao" },
  { value: "price,asc", label: "Giá tăng dần" },
  { value: "price,desc", label: "Giá giảm dần" },
]

type Params = {
  search?: string
  categoryId?: string
  brandId?: string
  skinType?: string
  title?: string
  focus?: string
  discounted?: string
}

export default function DeviceListScreen() {
  const params = useLocalSearchParams<Params>()
  const [search, setSearch] = useState(params.search ?? "")
  const [query, setQuery] = useState(params.search ?? "")
  const [categoryId, setCategoryId] = useState<number>(Number(params.categoryId) || 0)
  const [sort, setSort] = useState(sorts[0].value)
  const [categories, setCategories] = useState<Category[]>([])
  const [devices, setDevices] = useState<Device[]>([])
  const [page, setPage] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)

  useEffect(() => {
    deviceApi.categories().then(setCategories).catch(() => setCategories([]))
  }, [])

  // debounce ô tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(
    async (nextPage: number, mode: "reset" | "more" | "refresh") => {
      const id = ++requestId.current
      if (mode === "reset") setLoading(true)
      if (mode === "more") setLoadingMore(true)
      if (mode === "refresh") setRefreshing(true)
      try {
        const result = await deviceApi.list({
          page: nextPage,
          size: 20,
          sort,
          search: query || undefined,
          categoryId: categoryId || undefined,
          brandId: Number(params.brandId) || undefined,
          skinType: params.skinType || undefined,
          onlyDiscounted: params.discounted === "1" || undefined,
        })
        if (id !== requestId.current) return
        setDevices((current) =>
          nextPage === 0 ? result.items : [...current, ...result.items],
        )
        setPage(nextPage)
        setHasNext(result.hasNext)
        setTotal(result.totalItems)
        setError(null)
      } catch (err) {
        if (id === requestId.current) setError(getErrorMessage(err))
      } finally {
        if (id === requestId.current) {
          setLoading(false)
          setLoadingMore(false)
          setRefreshing(false)
        }
      }
    },
    [query, categoryId, sort, params.brandId, params.skinType, params.discounted],
  )

  useEffect(() => {
    void load(0, "reset")
  }, [load])

  const header = (
    <View>
      <ScreenHeader
        back
        subtitle={loading ? "Đang tìm..." : `${total} thiết bị`}
        title={params.title || "Thiết bị chăm sóc da"}
      />
      <View style={styles.search}>
        <Ionicons color={colors.mutedForeground} name="search" size={20} />
        <TextInput
          autoFocus={params.focus === "1"}
          onChangeText={setSearch}
          placeholder="Tìm thiết bị chăm sóc da..."
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="search"
          style={styles.searchInput}
          value={search}
        />
        {search ? (
          <Ionicons
            color={colors.mutedForeground}
            name="close-circle"
            onPress={() => setSearch("")}
            size={19}
          />
        ) : null}
      </View>
      {categories.length ? (
        <FilterChips
          onChange={setCategoryId}
          options={[
            { value: 0, label: "Tất cả" },
            ...categories.map((item) => ({ value: item.id, label: item.name })),
          ]}
          value={categoryId}
        />
      ) : null}
      <View style={styles.sortRow}>
        <Ionicons color={colors.mutedForeground} name="swap-vertical" size={16} />
        <FilterChips onChange={setSort} options={sorts} value={sort} />
      </View>
    </View>
  )

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <FlatList
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load(0, "reset")} />
          ) : (
            <EmptyBlock
              description="Thử từ khóa khác hoặc bỏ bớt bộ lọc."
              icon="search-outline"
              title="Không tìm thấy thiết bị"
            />
          )
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={colors.primary} style={styles.footer} /> : null
        }
        ListHeaderComponent={header}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.content}
        data={loading ? [] : devices}
        keyExtractor={(item) => String(item.id)}
        keyboardShouldPersistTaps="handled"
        numColumns={2}
        onEndReached={() => {
          if (hasNext && !loadingMore && !loading) void load(page + 1, "more")
        }}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            colors={[colors.primary]}
            onRefresh={() => load(0, "refresh")}
            refreshing={refreshing}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <DeviceCard device={item} fullWidth />
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.lg, paddingBottom: 40 },
  search: {
    height: 50,
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchInput: { flex: 1, color: colors.foreground, fontSize: 14 },
  sortRow: { marginTop: -spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  column: { gap: spacing.md },
  cell: { flex: 1, marginBottom: spacing.md },
  loader: { marginTop: 60 },
  footer: { marginVertical: spacing.lg },
})
