import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing, typography } from "@/constants/theme"
import { authApi } from "@/services/api/auth.api"
import { getErrorMessage } from "@/services/api/client"

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Vui lòng nhập email hợp lệ.")
      return
    }
    setLoading(true)
    setError(null)
    try {
      await authApi.forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(getErrorMessage(err, "Không gửi được yêu cầu."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen>
      <Pressable
        accessibilityLabel="Quay lại"
        hitSlop={10}
        onPress={() => router.back()}
        style={styles.back}
      >
        <Ionicons color={colors.staffPrimary} name="chevron-back" size={22} />
      </Pressable>
      <View style={styles.icon}>
        <Ionicons color={colors.primary} name="mail-unread-outline" size={34} />
      </View>
      <Text style={styles.title}>Khôi phục mật khẩu</Text>
      <Text style={styles.description}>
        {sent
          ? "Hướng dẫn đặt lại mật khẩu đã được gửi. Hãy kiểm tra hộp thư của bạn."
          : "Nhập email đã đăng ký. CareVia sẽ gửi liên kết đặt lại mật khẩu cho bạn."}
      </Text>
      {!sent ? (
        <View style={styles.form}>
          <TextField
            keyboardType="email-address"
            label="Email"
            onChangeText={setEmail}
            placeholder="ban@example.com"
            value={email}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <PrimaryButton loading={loading} onPress={handleSubmit}>
            Gửi hướng dẫn
          </PrimaryButton>
        </View>
      ) : (
        <View style={styles.form}>
          <PrimaryButton onPress={() => router.replace("/(auth)/login")}>
            Quay lại đăng nhập
          </PrimaryButton>
        </View>
      )}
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
  icon: {
    width: 68,
    height: 68,
    marginTop: 72,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
  },
  title: {
    marginTop: spacing.xxl,
    color: colors.staffPrimary,
    fontSize: typography.title,
    fontWeight: "900",
    textAlign: "center",
  },
  description: {
    marginTop: spacing.md,
    color: colors.mutedForeground,
    fontSize: typography.body,
    lineHeight: 23,
    textAlign: "center",
  },
  form: { marginTop: 36, gap: spacing.xl },
  error: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff1f2",
    color: colors.danger,
    fontSize: 13,
  },
})
