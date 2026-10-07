import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { devices } from "@/features/devices/device.mock"
import { colors, radius, spacing } from "@/constants/theme"

export default function WishlistScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <FlatList
        ListHeaderComponent={
          <>
            <ScreenHeader
              action={
                <Pressable style={styles.clear}>
                  <Ionicons
                    color={colors.danger}
                    name="trash-outline"
                    size={17}
                  />
                  <Text style={styles.clearText}>Xóa tất cả</Text>
                </Pressable>
              }
              back
              subtitle="4 thiết bị đã lưu"
              title="Yêu thích"
            />
          </>
        }
        contentContainerStyle={styles.content}
        data={devices}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <DeviceCard device={item} fullWidth />
            <Pressable
              onPress={() => router.push("/(client)/cart")}
              style={styles.add}
            >
              <Ionicons
                color={colors.primary}
                name="bag-add-outline"
                size={18}
              />
              <Text style={styles.addText}>Thêm vào giỏ</Text>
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
  addText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
})
