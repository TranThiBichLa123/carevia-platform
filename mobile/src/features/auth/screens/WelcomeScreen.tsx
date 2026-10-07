import { router } from "expo-router"
import { Image, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { colors, spacing, typography } from "@/constants/theme"
import Brand from "@/features/auth/components/Brand"

export default function WelcomeScreen() {
  return (
    <Screen>
      <View style={styles.illustrationArea}>
        <View style={styles.bubbleLarge} />
        <View style={styles.bubbleSmall} />
        <Image
          accessibilityLabel="Minh họa chào mừng đến CareVia"
          resizeMode="contain"
          source={require("../../../../assets/welcome.png")}
          style={styles.illustration}
        />
      </View>

      <View style={styles.content}>
        <Brand />
        <View style={styles.copy}>
          <Text style={styles.title}>
            Sức khỏe của bạn,{"\n"}
            <Text style={styles.titleAccent}>ưu tiên của chúng tôi</Text>
          </Text>
          <Text style={styles.description}>
            Kết nối cùng CareVia để được chăm sóc sức khỏe thuận tiện, an tâm
            mỗi ngày.
          </Text>
        </View>
        <View style={styles.actions}>
          <PrimaryButton onPress={() => router.push("/(auth)/login")}>
            Đăng nhập
          </PrimaryButton>
          <PrimaryButton
            onPress={() => router.push("/(auth)/sign-up")}
            variant="secondary"
          >
            Tạo tài khoản
          </PrimaryButton>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  illustrationArea: {
    height: "43%",
    marginHorizontal: -spacing.screen,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.primaryLight,
  },
  illustration: { width: "94%", height: "90%" },
  bubbleLarge: {
    position: "absolute",
    right: -60,
    top: -70,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(21,159,216,0.12)",
  },
  bubbleSmall: {
    position: "absolute",
    left: -45,
    bottom: -55,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(169,107,222,0.08)",
  },
  content: { flex: 1, paddingTop: spacing.xxl },
  copy: { marginTop: spacing.xxl, alignItems: "center" },
  title: {
    color: colors.staffPrimary,
    fontSize: typography.title,
    lineHeight: 37,
    fontWeight: "900",
    textAlign: "center",
  },
  titleAccent: { color: colors.primary },
  description: {
    maxWidth: 320,
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: typography.body,
    lineHeight: 23,
    textAlign: "center",
  },
  actions: { marginTop: "auto", gap: spacing.md, paddingBottom: spacing.xxl },
})
