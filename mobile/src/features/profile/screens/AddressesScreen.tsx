import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import TextField from "@/components/ui/TextField"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { useSession } from "@/lib/store"
import { accountApi } from "@/services/api/auth.api"
import { getErrorMessage } from "@/services/api/client"
import type { Address } from "@/services/api/types"

type Form = { street: string; ward: string; district: string; city: string; isDefault: boolean }
const emptyForm: Form = { street: "", ward: "", district: "", city: "", isDefault: false }

export default function AddressesScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const refreshMe = useSession((state) => state.refreshMe)
  const [editing, setEditing] = useState<Address | "new" | null>(null)
  const [form, setForm] = useState<Form>(emptyForm)
  const [saving, setSaving] = useState(false)
  const { data, setData, loading, error, refresh, refreshing } = useApi(
    () => accountApi.getAddresses(),
    [],
    { enabled: authenticated },
  )
  const addresses = data ?? []

  function openForm(address: Address | "new") {
    setEditing(address)
    setForm(
      address === "new"
        ? { ...emptyForm, isDefault: addresses.length === 0 }
        : {
            street: address.street ?? "",
            ward: address.ward ?? "",
            district: address.district ?? "",
            city: address.city ?? "",
            isDefault: Boolean(address.isDefault),
          },
    )
  }

  async function save() {
    if (!form.street.trim() || !form.city.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập số nhà/đường và tỉnh/thành phố.")
      return
    }
    setSaving(true)
    const payload = {
      street: form.street.trim(),
      ward: form.ward.trim() || undefined,
      district: form.district.trim() || undefined,
      city: form.city.trim(),
      isDefault: form.isDefault,
    }
    try {
      const next =
        editing === "new" || !editing
          ? await accountApi.addAddress(payload)
          : await accountApi.updateAddress(editing.id, payload)
      setData(next)
      setEditing(null)
      void refreshMe().catch(() => undefined)
    } catch (err) {
      Alert.alert("Không lưu được địa chỉ", getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function remove(address: Address) {
    Alert.alert("Xóa địa chỉ?", address.street, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            setData(await accountApi.deleteAddress(address.id))
            void refreshMe().catch(() => undefined)
          } catch (err) {
            Alert.alert("Không xóa được", getErrorMessage(err))
          }
        },
      },
    ])
  }

  async function makeDefault(address: Address) {
    try {
      setData(
        await accountApi.updateAddress(address.id, {
          street: address.street ?? "",
          ward: address.ward,
          district: address.district,
          city: address.city ?? "",
          isDefault: true,
        }),
      )
    } catch (err) {
      Alert.alert("Không cập nhật được", getErrorMessage(err))
    }
  }

  const update = (key: keyof Form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }))

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          authenticated ? (
            <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          action={
            authenticated && !editing ? (
              <Pressable onPress={() => openForm("new")} style={styles.addButton}>
                <Ionicons color={colors.primary} name="add" size={18} />
                <Text style={styles.addText}>Thêm</Text>
              </Pressable>
            ) : undefined
          }
          back
          subtitle={`${addresses.length} địa chỉ giao hàng`}
          title="Sổ địa chỉ"
        />

        {!authenticated ? (
          <LoginRequired />
        ) : editing ? (
          <Card style={styles.form}>
            <Text style={styles.formTitle}>
              {editing === "new" ? "Thêm địa chỉ mới" : "Cập nhật địa chỉ"}
            </Text>
            <TextField
              autoCapitalize="sentences"
              label="Số nhà, tên đường *"
              onChangeText={update("street")}
              placeholder="123 Lê Lợi"
              value={form.street}
            />
            <TextField
              autoCapitalize="words"
              label="Phường/Xã"
              onChangeText={update("ward")}
              placeholder="Phường Bến Nghé"
              value={form.ward}
            />
            <TextField
              autoCapitalize="words"
              label="Quận/Huyện"
              onChangeText={update("district")}
              placeholder="Quận 1"
              value={form.district}
            />
            <TextField
              autoCapitalize="words"
              label="Tỉnh/Thành phố *"
              onChangeText={update("city")}
              placeholder="TP. Hồ Chí Minh"
              value={form.city}
            />
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Đặt làm địa chỉ mặc định</Text>
              <Switch
                onValueChange={(value) => setForm((current) => ({ ...current, isDefault: value }))}
                thumbColor={colors.background}
                trackColor={{ false: colors.border, true: colors.primary }}
                value={form.isDefault}
              />
            </View>
            <PrimaryButton loading={saving} onPress={save}>
              Lưu địa chỉ
            </PrimaryButton>
            <PrimaryButton onPress={() => setEditing(null)} variant="secondary">
              Hủy
            </PrimaryButton>
          </Card>
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !addresses.length ? (
          <EmptyBlock
            action="Thêm địa chỉ"
            description="Giúp CareVia giao hàng nhanh và chính xác hơn."
            icon="location-outline"
            onPress={() => openForm("new")}
            title="Chưa có địa chỉ giao hàng"
          />
        ) : (
          <View style={styles.list}>
            {addresses.map((address) => (
              <Card key={address.id} style={styles.item}>
                <View style={styles.itemTop}>
                  <Ionicons color={colors.primary} name="location" size={20} />
                  <View style={styles.itemCopy}>
                    <Text style={styles.street}>{address.street}</Text>
                    <Text style={styles.detail}>
                      {[address.ward, address.district, address.city].filter(Boolean).join(", ")}
                    </Text>
                  </View>
                  {address.isDefault ? <Text style={styles.defaultChip}>Mặc định</Text> : null}
                </View>
                <View style={styles.itemActions}>
                  {!address.isDefault ? (
                    <Pressable onPress={() => makeDefault(address)}>
                      <Text style={styles.link}>Đặt mặc định</Text>
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => openForm(address)}>
                    <Text style={styles.link}>Sửa</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(address)}>
                    <Text style={[styles.link, styles.danger]}>Xóa</Text>
                  </Pressable>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  addText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  form: { marginTop: spacing.lg, gap: spacing.md },
  formTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel: { color: colors.foreground, fontSize: 14, fontWeight: "700" },
  list: { marginTop: spacing.lg, gap: spacing.md },
  item: { gap: spacing.md },
  itemTop: { flexDirection: "row", gap: spacing.md },
  itemCopy: { flex: 1 },
  street: { color: colors.foreground, fontSize: 15, fontWeight: "800" },
  detail: { marginTop: 3, color: colors.mutedForeground, fontSize: 13, lineHeight: 19 },
  defaultChip: {
    alignSelf: "flex-start",
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },
  itemActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  link: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  danger: { color: colors.danger },
})
