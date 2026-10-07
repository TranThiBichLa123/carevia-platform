import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import DeviceCard from "@/features/devices/components/DeviceCard"
import { devices } from "@/features/devices/device.mock"
import { assets } from "@/constants/assets"
import { colors, radius, spacing, typography } from "@/constants/theme"

const quickLinks = [
  { label: "Đặt lịch trải nghiệm", icon: "calendar-outline" },
  { label: "Mua theo loại da", icon: "sparkles-outline" },
  { label: "Hỗ trợ khách hàng", icon: "chatbubble-ellipses-outline" },
] as const

export default function HomeScreen() {
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.hello}>Chào mừng trở lại</Text>
            <Text style={styles.name}>Bích La</Text>
          </View>
          <View style={styles.headerActions}>
            <HeaderButton
              icon="heart-outline"
              onPress={() => router.push("/(client)/wishlist")}
            />
            <HeaderButton
              icon="notifications-outline"
              onPress={() => router.push("/(client)/notifications")}
            />
            <HeaderButton
              icon="bag-outline"
              onPress={() => router.push("/(client)/cart")}
            />
          </View>
        </View>

        <Pressable style={styles.search}>
          <Ionicons color={colors.mutedForeground} name="search" size={20} />
          <Text style={styles.searchText}>Tìm thiết bị chăm sóc da...</Text>
        </Pressable>

        <View style={styles.hero}>
          <Image source={assets.homeHero} style={styles.heroImage} />
          <View style={styles.heroOverlay} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>TRẢI NGHIỆM MIỄN PHÍ</Text>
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
          {quickLinks.map((item, index) => (
            <Pressable
              key={item.label}
              onPress={() =>
                index === 0
                  ? router.push("/(client)/(tabs)/explore")
                  : undefined
              }
              style={styles.quickItem}
            >
              <View style={styles.quickIcon}>
                <Ionicons color={colors.primary} name={item.icon} size={22} />
              </View>
              <Text style={styles.quickText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <SectionTitle
          action="Xem tất cả"
          onPress={() => router.push("/(client)/(tabs)/explore")}
          title="Gợi ý cho bạn"
        />
        <ScrollView
          contentContainerStyle={styles.horizontal}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {devices.map((device) => (
            <DeviceCard compact device={device} key={device.id} />
          ))}
        </ScrollView>

        <View style={styles.careBanner}>
          <View style={styles.careCopy}>
            <Text style={styles.careEyebrow}>CARE VIA AI</Text>
            <Text style={styles.careTitle}>
              Chưa biết thiết bị nào phù hợp?
            </Text>
            <Text style={styles.careText}>
              Trả lời vài câu hỏi để nhận gợi ý cá nhân hóa.
            </Text>
          </View>
          <View style={styles.careIcon}>
            <Ionicons color={colors.background} name="sparkles" size={28} />
          </View>
        </View>

        <SectionTitle title="Giải pháp cho từng vấn đề da" />
        <View style={styles.solution}>
          <Image source={assets.homeFeature} style={styles.solutionImage} />
          <View style={styles.solutionCopy}>
            <Text style={styles.solutionTitle}>Chống lão hóa</Text>
            <Text style={styles.solutionText}>
              Công nghệ chăm sóc chuyên sâu, an toàn tại nhà.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function HeaderButton({
  icon,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  onPress: () => void
}) {
  return (
    <Pressable onPress={onPress} style={styles.headerButton}>
      <Ionicons color={colors.staffPrimary} name={icon} size={20} />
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
