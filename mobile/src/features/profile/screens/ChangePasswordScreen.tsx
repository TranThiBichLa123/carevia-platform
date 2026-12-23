import { router } from "expo-router"
import { useState } from "react"
import { Alert, ScrollView, StyleSheet, Text } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { LoginRequired } from "@/components/ui/StateViews"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing } from "@/constants/theme"
import { useSession } from "@/lib/store"
import { authApi } from "@/services/api/auth.api"
import { getErrorMessage } from "@/services/api/client"

export default function ChangePasswordScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (!oldPassword || !newPassword) return setError("Vui lòng nhập đầy đủ mật khẩu.")
    if (newPassword.length < 6) return setError("Mật khẩu mới tối thiểu 6 ký tự.")
    if (newPassword !== confirmation) return setError("Mật khẩu xác nhận không khớp.")
    if (newPassword === oldPassword) return setError("Mật khẩu mới phải khác mật khẩu cũ.")
    setSaving(true)
    setError(null)
    try {
      await authApi.changePassword(oldPassword, newPassword)
      Alert.alert("Đổi mật khẩu thành công")
      router.back()
    } catch (err) {
      setError(getErrorMessage(err, "Không đổi được mật khẩu."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenHeader back subtitle="Bảo vệ tài khoản CareVia" title="Đổi mật khẩu" />
        {!authenticated ? (
          <LoginRequired />
        ) : (
          <Card style={styles.card}>
            <TextField
              label="Mật khẩu hiện tại"
              onChangeText={setOldPassword}
              placeholder="Nhập mật khẩu hiện tại"
              secure
              value={oldPassword}
            />
            <TextField
              label="Mật khẩu mới"
              onChangeText={setNewPassword}
              placeholder="Tối thiểu 6 ký tự"
              secure
              value={newPassword}
            />
            <TextField
              label="Xác nhận mật khẩu mới"
              onChangeText={setConfirmation}
              placeholder="Nhập lại mật khẩu mới"
              secure
              value={confirmation}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton loading={saving} onPress={submit}>
              Cập nhật mật khẩu
            </PrimaryButton>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  card: { marginTop: spacing.lg, gap: spacing.lg },
  error: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff1f2",
    color: colors.danger,
    fontSize: 13,
  },
})
