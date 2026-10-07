import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing, typography } from "@/constants/theme"
import Brand from "@/features/auth/components/Brand"

export default function LoginScreen() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  return (
    <Screen scroll>
      <Pressable
        accessibilityLabel="Quay lại"
        hitSlop={10}
        onPress={() => router.back()}
        style={styles.back}
      >
        <Ionicons color={colors.staffPrimary} name="chevron-back" size={22} />
      </Pressable>

      <View style={styles.brand}>
        <Brand />
      </View>
      <View style={styles.heading}>
        <Text style={styles.title}>
          Chào mừng <Text style={styles.accent}>trở lại</Text>
        </Text>
        <Text style={styles.description}>
          Đăng nhập để tiếp tục hành trình chăm sóc sức khỏe cùng CareVia.
        </Text>
      </View>

      <View style={styles.form}>
        <Pressable
          onPress={() => {
            setEmail("demo@carevia.vn")
            setPassword("Carevia@123")
          }}
          style={styles.demoAccount}
        >
          <View style={styles.demoIcon}>
            <Ionicons color={colors.primary} name="flask-outline" size={19} />
          </View>
          <View style={styles.demoCopy}>
            <Text style={styles.demoTitle}>Tài khoản trải nghiệm</Text>
            <Text style={styles.demoDescription}>
              Nhấn để điền nhanh thông tin đăng nhập
            </Text>
          </View>
          <Ionicons
            color={colors.mutedForeground}
            name="chevron-forward"
            size={18}
          />
        </Pressable>
        <TextField
          keyboardType="email-address"
          label="Email"
          onChangeText={setEmail}
          placeholder="ban@example.com"
          value={email}
        />
        <TextField
          label="Mật khẩu"
          onChangeText={setPassword}
          placeholder="Nhập mật khẩu"
          secure
          value={password}
        />
        <Pressable onPress={() => router.push("/(auth)/forgot-password")}>
          <Text style={styles.forgot}>Quên mật khẩu?</Text>
        </Pressable>
        <PrimaryButton onPress={() => router.replace("/(client)/home")}>
          Đăng nhập
        </PrimaryButton>
        <Pressable onPress={() => router.replace("/(client)/home")}>
          <Text style={styles.demoLogin}>
            Bỏ qua đăng nhập và xem giao diện
          </Text>
        </Pressable>
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Bạn chưa có tài khoản? </Text>
        <Pressable onPress={() => router.replace("/(auth)/sign-up")}>
          <Text style={styles.switchLink}>Đăng ký ngay</Text>
        </Pressable>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    marginTop: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  brand: { marginTop: spacing.xl },
  heading: { marginTop: 44, alignItems: "center" },
  title: {
    color: colors.staffPrimary,
    fontSize: typography.title,
    fontWeight: "900",
  },
  accent: { color: colors.primary },
  description: {
    maxWidth: 310,
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: typography.body,
    lineHeight: 22,
    textAlign: "center",
  },
  form: { marginTop: 36, gap: spacing.lg },
  demoAccount: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  demoIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  demoCopy: { flex: 1 },
  demoTitle: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  demoDescription: {
    marginTop: 2,
    color: colors.mutedForeground,
    fontSize: 11,
  },
  forgot: {
    marginTop: -spacing.xs,
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
  },
  demoLogin: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  switchRow: {
    marginTop: spacing.xl,
    flexDirection: "row",
    justifyContent: "center",
  },
  switchText: { color: colors.mutedForeground, fontSize: 14 },
  switchLink: { color: colors.primary, fontSize: 14, fontWeight: "800" },
})
