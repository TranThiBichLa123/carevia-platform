import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, StyleSheet, Text, View } from "react-native"
import Screen from "@/components/layout/Screen"
import PrimaryButton from "@/components/ui/PrimaryButton"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing, typography } from "@/constants/theme"
import Brand from "@/features/auth/components/Brand"
import { authApi } from "@/services/api/auth.api"
import { getErrorMessage } from "@/services/api/client"

export default function SignUpScreen() {
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  function validate() {
    if (!name.trim()) return "Vui lòng nhập họ và tên."
    if (!/^[^@\s]{3,30}$/.test(username.trim()))
      return "Tên đăng nhập 3–30 ký tự, không chứa @ hoặc khoảng trắng."
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Email không hợp lệ."
    if (password.length < 6) return "Mật khẩu tối thiểu 6 ký tự."
    if (password !== confirmation) return "Mật khẩu xác nhận không khớp."
    return null
  }

  async function handleSignUp() {
    const message = validate()
    if (message) {
      setError(message)
      return
    }
    setLoading(true)
    setError(null)
    try {
      await authApi.register({ username, email, password, fullName: name })
      setRegisteredEmail(email.trim())
    } catch (err) {
      setError(getErrorMessage(err, "Đăng ký thất bại."))
    } finally {
      setLoading(false)
    }
  }

  async function resend() {
    if (!registeredEmail) return
    try {
      await authApi.resendVerification(registeredEmail)
      Alert.alert("Đã gửi lại", "Vui lòng kiểm tra hộp thư của bạn.")
    } catch (err) {
      Alert.alert("Không gửi được", getErrorMessage(err))
    }
  }

  if (registeredEmail) {
    return (
      <Screen>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Ionicons color={colors.success} name="mail-open-outline" size={36} />
          </View>
          <Text style={styles.title}>Kiểm tra email</Text>
          <Text style={styles.description}>
            CareVia đã gửi liên kết kích hoạt tới {registeredEmail}. Mở email và xác minh
            tài khoản trước khi đăng nhập.
          </Text>
          <View style={styles.successActions}>
            <PrimaryButton onPress={() => router.replace("/(auth)/login")}>
              Đi đến đăng nhập
            </PrimaryButton>
            <PrimaryButton onPress={resend} variant="secondary">
              Gửi lại email xác minh
            </PrimaryButton>
          </View>
        </View>
      </Screen>
    )
  }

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
          onChangeText={(value) => {
            setEmail(value)
            if (!username) setUsername(value.split("@")[0].replace(/\s/g, ""))
          }}
          placeholder="ban@example.com"
          value={email}
        />
        <TextField
          label="Tên đăng nhập"
          onChangeText={setUsername}
          placeholder="nguyenvanan"
          value={username}
        />
        <TextField
          label="Mật khẩu"
          onChangeText={setPassword}
          placeholder="Tối thiểu 6 ký tự"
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
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton loading={loading} onPress={handleSignUp}>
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
  error: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff1f2",
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
  },
  successWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md },
  successIcon: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    backgroundColor: colors.successLight,
  },
  successActions: { width: "100%", marginTop: spacing.xl, gap: spacing.md },
  switchText: { color: colors.mutedForeground, fontSize: 14 },
  switchLink: { color: colors.primary, fontSize: 14, fontWeight: "800" },
})
