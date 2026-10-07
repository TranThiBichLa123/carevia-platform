import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing, typography } from "@/constants/theme"
import Brand from "@/features/auth/components/Brand"

export default function SignUpScreen() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")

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
          Tạo <Text style={styles.accent}>tài khoản</Text>
        </Text>
        <Text style={styles.description}>
          Bắt đầu hành trình chăm sóc sức khỏe của bạn cùng CareVia.
        </Text>
      </View>

      <View style={styles.form}>
        <TextField
          autoCapitalize="words"
          label="Họ và tên"
          onChangeText={setName}
          placeholder="Nguyễn Văn An"
          value={name}
        />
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
          placeholder="Tối thiểu 8 ký tự"
          secure
          value={password}
        />
        <TextField
          label="Xác nhận mật khẩu"
          onChangeText={setConfirmation}
          placeholder="Nhập lại mật khẩu"
          secure
          value={confirmation}
        />
        <PrimaryButton onPress={() => router.replace("/(client)/home")}>
          Tạo tài khoản
        </PrimaryButton>
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Bạn đã có tài khoản? </Text>
        <Pressable onPress={() => router.replace("/(auth)/login")}>
          <Text style={styles.switchLink}>Đăng nhập</Text>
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
  brand: { marginTop: spacing.md },
  heading: { marginTop: spacing.xxl, alignItems: "center" },
  title: {
    color: colors.staffPrimary,
    fontSize: typography.title,
    fontWeight: "900",
  },
  accent: { color: colors.primary },
  description: {
    maxWidth: 300,
    marginTop: spacing.sm,
    color: colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  form: { marginTop: spacing.xxl, gap: spacing.md },
  switchRow: {
    marginVertical: spacing.xl,
    flexDirection: "row",
    justifyContent: "center",
  },
  switchText: { color: colors.mutedForeground, fontSize: 14 },
  switchLink: { color: colors.primary, fontSize: 14, fontWeight: "800" },
})
