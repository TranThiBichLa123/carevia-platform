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
import { services } from "@/features/booking/booking.mock"
import { colors, radius, shadow, spacing } from "@/constants/theme"

const filters = ["Tất cả", "Làm sạch", "Chống lão hóa", "Thư giãn"]

export default function ServiceDiscoveryScreen() {
  const [filter, setFilter] = useState("Tất cả")

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          subtitle="Trải nghiệm miễn phí trước khi mua"
          title="Đặt lịch trải nghiệm"
        />
        <View style={styles.search}>
          <Ionicons color={colors.mutedForeground} name="search" size={20} />
          <Text style={styles.searchText}>Tìm dịch vụ hoặc thiết bị...</Text>
          <Pressable style={styles.filterButton}>
            <Ionicons
              color={colors.background}
              name="options-outline"
              size={19}
            />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={styles.filters}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {filters.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[styles.filter, filter === item && styles.filterActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.resultRow}>
          <Text style={styles.resultText}>
            Tìm thấy {services.length} dịch vụ
          </Text>
          <Pressable style={styles.sort}>
            <Text style={styles.sortText}>Mới nhất</Text>
            <Ionicons
              color={colors.mutedForeground}
              name="chevron-down"
              size={16}
            />
          </Pressable>
        </View>
        <View style={styles.list}>
          {services.map((service) => (
            <View key={service.id} style={styles.card}>
              <View style={styles.imageWrap}>
                <Image source={service.image} style={styles.image} />
                <View style={styles.discount}>
                  <Text style={styles.discountText}>{service.discount}</Text>
                </View>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.category}>{service.category}</Text>
                <Text style={styles.name}>{service.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{service.price}</Text>
                  <Text style={styles.oldPrice}>{service.oldPrice}</Text>
                </View>
                <Pressable
                  onPress={() => router.push("/(client)/(tabs)/bookings")}
                  style={styles.book}
                >
                  <Ionicons
                    color={colors.background}
                    name="calendar-outline"
                    size={18}
                  />
                  <Text style={styles.bookText}>Đặt lịch trải nghiệm</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xxl },
  search: {
    height: 50,
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingLeft: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  searchText: { flex: 1, color: colors.mutedForeground, fontSize: 13 },
  filterButton: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  filters: { gap: spacing.sm, paddingVertical: spacing.lg },
  filter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.muted,
  },
  filterActive: { backgroundColor: colors.primary },
  filterText: {
    color: colors.mutedForeground,
    fontSize: 12,
    fontWeight: "700",
  },
  filterTextActive: { color: colors.background },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultText: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  sort: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  sortText: { color: colors.mutedForeground, fontSize: 12 },
  list: { marginTop: spacing.md, gap: spacing.lg },
  card: {
    overflow: "hidden",
    borderRadius: radius.lg,
    backgroundColor: colors.background,
    ...shadow.card,
  },
  imageWrap: { height: 200 },
  image: { width: "100%", height: "100%" },
  discount: {
    position: "absolute",
    left: spacing.md,
    top: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.danger,
  },
  discountText: { color: colors.background, fontSize: 11, fontWeight: "900" },
  cardContent: { padding: spacing.lg },
  category: { color: colors.mutedForeground, fontSize: 11 },
  name: {
    marginTop: spacing.xs,
    color: colors.staffPrimary,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "900",
  },
  priceRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  price: { color: colors.staffPrimary, fontSize: 18, fontWeight: "900" },
  oldPrice: {
    color: colors.mutedForeground,
    fontSize: 12,
    textDecorationLine: "line-through",
  },
  book: {
    height: 50,
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.staffPrimary,
  },
  bookText: { color: colors.background, fontSize: 13, fontWeight: "900" },
})
