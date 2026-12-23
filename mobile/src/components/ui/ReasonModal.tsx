import { useEffect, useState } from "react"
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { colors, radius, spacing } from "@/constants/theme"

/** Hộp thoại nhập lý do (hủy đơn, hủy lịch, trả hàng...) — chạy được cả Android & iOS */
export default function ReasonModal({
  visible,
  title,
  description,
  placeholder = "Nhập lý do...",
  confirmLabel = "Xác nhận",
  suggestions = [],
  loading = false,
  onCancel,
  onConfirm,
}: {
  visible: boolean
  title: string
  description?: string
  placeholder?: string
  confirmLabel?: string
  suggestions?: string[]
  loading?: boolean
  onCancel: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState("")

  useEffect(() => {
    if (visible) setReason("")
  }, [visible])

  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <Pressable onPress={onCancel} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <Text style={styles.title}>{title}</Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
          {suggestions.length ? (
            <View style={styles.suggestions}>
              {suggestions.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setReason(item)}
                  style={[styles.suggestion, reason === item && styles.suggestionActive]}
                >
                  <Text
                    style={[
                      styles.suggestionText,
                      reason === item && styles.suggestionTextActive,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <TextInput
            multiline
            onChangeText={setReason}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedForeground}
            style={styles.input}
            value={reason}
          />
          <View style={styles.actions}>
            <View style={styles.flex}>
              <PrimaryButton onPress={onCancel} variant="secondary">
                Đóng
              </PrimaryButton>
            </View>
            <View style={styles.flex}>
              <PrimaryButton
                disabled={!reason.trim()}
                loading={loading}
                onPress={() => onConfirm(reason.trim())}
              >
                {confirmLabel}
              </PrimaryButton>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15,23,43,0.45)",
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.xxl,
    paddingBottom: 36,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.background,
  },
  title: { color: colors.staffPrimary, fontSize: 18, fontWeight: "900" },
  description: { color: colors.mutedForeground, fontSize: 13, lineHeight: 19 },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  suggestion: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
  },
  suggestionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  suggestionText: { color: colors.mutedForeground, fontSize: 12, fontWeight: "700" },
  suggestionTextActive: { color: colors.primary },
  input: {
    minHeight: 90,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.foreground,
    fontSize: 14,
    textAlignVertical: "top",
  },
  actions: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
})
