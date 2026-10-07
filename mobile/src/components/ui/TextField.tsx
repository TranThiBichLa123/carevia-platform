import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import {
  KeyboardTypeOptions,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { colors, radius, spacing } from "@/constants/theme"

type TextFieldProps = {
  label: string
  placeholder: string
  value: string
  onChangeText: (value: string) => void
  secure?: boolean
  keyboardType?: KeyboardTypeOptions
  autoCapitalize?: "none" | "sentences" | "words" | "characters"
}

export default function TextField({
  label,
  placeholder,
  value,
  onChangeText,
  secure = false,
  keyboardType,
  autoCapitalize = "none",
}: TextFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.field}>
        <TextInput
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          secureTextEntry={secure && !visible}
          style={styles.input}
          value={value}
        />
        {secure ? (
          <Pressable
            accessibilityLabel={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            hitSlop={10}
            onPress={() => setVisible((current) => !current)}
          >
            <Ionicons
              color={colors.mutedForeground}
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={21}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  label: { color: colors.staffPrimary, fontSize: 13, fontWeight: "700" },
  field: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
  },
  input: { flex: 1, color: colors.foreground, fontSize: 15 },
})
