import { ReactNode } from "react"
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native"
import { colors, radius } from "@/constants/theme"

type PrimaryButtonProps = {
  children: ReactNode
  onPress?: () => void
  loading?: boolean
  disabled?: boolean
  variant?: "primary" | "secondary"
}

export default function PrimaryButton({
  children,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
}: PrimaryButtonProps) {
  const inactive = disabled || loading

  return (
    <Pressable
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "secondary" && styles.secondaryButton,
        pressed && styles.pressed,
        inactive && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.background} />
      ) : (
        <Text
          style={[
            styles.label,
            variant === "secondary" && styles.secondaryLabel,
          ]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 4,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.background,
    shadowOpacity: 0,
    elevation: 0,
  },
  label: { color: colors.background, fontSize: 16, fontWeight: "800" },
  secondaryLabel: { color: colors.primary },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.55 },
})
