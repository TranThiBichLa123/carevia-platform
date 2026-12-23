import { router } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import FilterChips from "@/components/ui/FilterChips"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { LoginRequired } from "@/components/ui/StateViews"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing } from "@/constants/theme"
import { useSession } from "@/lib/store"
import { accountApi } from "@/services/api/auth.api"
import { deviceApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"
import type { Gender } from "@/services/api/types"

const DEFAULT_SKIN_TYPES = ["Da dầu", "Da khô", "Da hỗn hợp", "Da thường", "Da nhạy cảm"]

/** dd/MM/yyyy ↔ yyyy-MM-dd */
const toDisplayDate = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "")
const toIsoDate = (display: string) => {
  const match = display.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!match) return null
  const [, d, m, y] = match
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
}

export default function EditProfileScreen() {
  const user = useSession((state) => state.user)
  const authenticated = useSession((state) => state.status === "authenticated")
  const refreshMe = useSession((state) => state.refreshMe)
  const [fullName, setFullName] = useState(user?.fullName ?? "")
  const [phone, setPhone] = useState(user?.phone ?? "")
  const [birthDate, setBirthDate] = useState(toDisplayDate(user?.birthday))
  const [gender, setGender] = useState<Gender | "">(user?.gender ?? "")
  const [skinType, setSkinType] = useState(user?.skinType ?? "")
  const [skinConcerns, setSkinConcerns] = useState(user?.skinConcerns ?? "")
  const [bio, setBio] = useState(user?.bio ?? "")
  const [skinTypes, setSkinTypes] = useState<string[]>(DEFAULT_SKIN_TYPES)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    deviceApi
      .skinTypes()
      .then((types) => {
        const merged = [...new Set([...types.filter(Boolean), ...DEFAULT_SKIN_TYPES])]
        setSkinTypes(merged)
      })
      .catch(() => undefined)
  }, [])

  async function save() {
    if (!fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập họ và tên.")
      return
    }
    if (phone.trim() && !/^0\d{9,10}$/.test(phone.trim())) {
      Alert.alert("Số điện thoại không hợp lệ", "Ví dụ: 0987654321")
      return
    }
    const isoBirth = birthDate.trim() ? toIsoDate(birthDate) : undefined
    if (isoBirth === null) {
      Alert.alert("Ngày sinh không hợp lệ", "Định dạng dd/mm/yyyy, ví dụ 20/10/2003")
      return
    }
    setSaving(true)
    try {
      await accountApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        birthDate: isoBirth,
        gender: gender || undefined,
        skinType: skinType || undefined,
        skinConcerns: skinConcerns.trim() || undefined,
        bio: bio.trim() || undefined,
      })
      await refreshMe()
      Alert.alert("Đã lưu hồ sơ")
      router.back()
    } catch (err) {
      Alert.alert("Không lưu được hồ sơ", getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle={user?.email} title="Chỉnh sửa hồ sơ" />
        {!authenticated ? (
          <LoginRequired />
        ) : (
          <>
            <Card style={styles.card}>
              <TextField
                autoCapitalize="words"
                label="Họ và tên"
                onChangeText={setFullName}
                placeholder="Nguyễn Văn An"
                value={fullName}
              />
              <TextField
                keyboardType="phone-pad"
                label="Số điện thoại"
                onChangeText={setPhone}
                placeholder="0987654321"
                value={phone}
              />
              <TextField
                keyboardType="numbers-and-punctuation"
                label="Ngày sinh (dd/mm/yyyy)"
                onChangeText={setBirthDate}
                placeholder="20/10/2003"
                value={birthDate}
              />
              <View>
                <Text style={styles.label}>Giới tính</Text>
                <FilterChips
                  onChange={setGender}
                  options={[
                    { value: "FEMALE", label: "Nữ" },
                    { value: "MALE", label: "Nam" },
                    { value: "OTHER", label: "Khác" },
                  ]}
                  value={gender}
                />
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Hồ sơ làn da</Text>
              <Text style={styles.hint}>Giúp CareVia gợi ý thiết bị phù hợp hơn.</Text>
              <View>
                <Text style={styles.label}>Loại da</Text>
                <FilterChips
                  onChange={setSkinType}
                  options={skinTypes.map((item) => ({ value: item, label: item }))}
                  value={skinType}
                />
              </View>
              <TextField
                autoCapitalize="sentences"
                label="Vấn đề da quan tâm"
                onChangeText={setSkinConcerns}
                placeholder="Mụn, lỗ chân lông, lão hóa..."
                value={skinConcerns}
              />
              <View style={styles.bioWrap}>
                <Text style={styles.label}>Giới thiệu</Text>
                <TextInput
                  multiline
                  onChangeText={setBio}
                  placeholder="Chia sẻ thói quen chăm sóc da của bạn"
                  placeholderTextColor={colors.mutedForeground}
                  style={styles.bio}
                  value={bio}
                />
              </View>
            </Card>

            <View style={styles.submit}>
              <PrimaryButton loading={saving} onPress={save}>
                Lưu thay đổi
              </PrimaryButton>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  card: { marginTop: spacing.lg, gap: spacing.md },
  cardTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  hint: { marginTop: -spacing.sm, color: colors.mutedForeground, fontSize: 12 },
  label: { color: colors.staffPrimary, fontSize: 13, fontWeight: "700" },
  bioWrap: { gap: spacing.sm },
  bio: {
    minHeight: 90,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.foreground,
    fontSize: 15,
    textAlignVertical: "top",
  },
  submit: { marginTop: spacing.xl },
})
