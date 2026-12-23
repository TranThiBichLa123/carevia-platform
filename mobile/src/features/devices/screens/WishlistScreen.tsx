import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { useApi } from "@/hooks/useApi"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { cartApi, wishlistApi } from "@/services/api/shopping.api"

export default function WishlistScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const wishlistIds = useSession((state) => state.wishlistIds)
  const setCartCount = useSession((state) => state.setCartCount)
  const [adding, setAdding] = useState<number | null>(null)
  const { data, loading, error, refresh, refreshing, setData } = useApi(
    () => wishlistApi.list(),
    [],
    { enabled: authenticated },
  )

  // Ẩn ngay thiết bị vừa bỏ tim trên thẻ
  const devices = (data ?? []).filter((device) => wishlistIds.includes(device.id))

  async function addToCart(deviceId: number) {
    setAdding(deviceId)
    try {
      const cart = await cartApi.add(deviceId, 1)
      setCartCount(cart.totalItems)
      Alert.alert("Đã thêm vào giỏ hàng", undefined, [
        { text: "Đóng", style: "cancel" },
        { text: "Xem giỏ", onPress: () => router.push("/(client)/cart") },
      ])
    } catch (err) {
      Alert.alert("Không thêm được", getErrorMessage(err))
    } finally {
      setAdding(null)
    }
  }

  function clearAll() {
    Alert.alert("Xóa tất cả yêu thích?", "Danh sách thiết bị đã lưu sẽ bị xóa.", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa tất cả",
        style: "destructive",
        onPress: async () => {
          try {
            await Promise.all(devices.map((device) => wishlistApi.remove(device.id)))
            setData([])
            useSession.setState({ wishlistIds: [] })
          } catch (err) {
            Alert.alert("Không xóa được", getErrorMessage(err))
            void refresh()
          }
        },
      },
    ])
  }

  const header = (
    <ScreenHeader
      action={
        devices.length ? (
          <Pressable onPress={clearAll} style={styles.clear}>
            <Ionicons color={colors.danger} name="trash-outline" size={17} />
            <Text style={styles.clearText}>Xóa tất cả</Text>
          </Pressable>
        ) : undefined
      }
      back
      subtitle={`${devices.length} thiết bị đã lưu`}
      title="Yêu thích"
    />
  )

  if (!authenticated) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <View style={styles.content}>{header}</View>
        <LoginRequired description="Đăng nhập để lưu và xem các thiết bị yêu thích." />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <FlatList
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} onRetry={refresh} />
          ) : (
            <EmptyBlock
              action="Khám phá thiết bị"
              description="Nhấn biểu tượng trái tim trên thiết bị để lưu lại."
              icon="heart-outline"
              onPress={() => router.push("/(client)/devices")}
              title="Chưa có thiết bị yêu thích"
            />
          )
        }
        ListHeaderComponent={header}
        contentContainerStyle={styles.content}
        data={loading ? [] : devices}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
        }
        renderItem={({ item }) => (
          <View style={styles.item}>
            <DeviceCard device={item} fullWidth />
            <Pressable
              disabled={adding === item.id}
              onPress={() => addToCart(item.id)}
              style={styles.add}
            >
              <Ionicons color={colors.primary} name="bag-add-outline" size={18} />
              <Text style={styles.addText}>
                {adding === item.id ? "Đang thêm..." : "Thêm vào giỏ"}
              </Text>
            </Pressable>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  item: { marginBottom: spacing.lg },
  clear: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
  },
  clearText: { color: colors.danger, fontSize: 12, fontWeight: "800" },
  add: {
    marginTop: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  addText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
})
