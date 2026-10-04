export const colors = {
  background: "#ffffff",
  foreground: "#171717",
  primary: "#159fd8",
  staffPrimary: "#173e77",
  adminPrimary: "#0f172b",
  primaryLight: "#e8f4fb",
  purple: "#a96bde",
  secondary: "#fbbf24",
  muted: "#f5f5f5",
  mutedForeground: "#737373",
  border: "#e5e5e5",
  danger: "#dc2626",
  success: "#16a34a",
  successLight: "#ecfdf3",
  warning: "#f59e0b",
  warningLight: "#fffbeb",
  infoLight: "#eef8fd",
  canvas: "#f7f9fb",
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  screen: 24,
} as const

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const

export const typography = {
  title: 28,
  heading: 22,
  body: 15,
  caption: 12,
} as const

export const shadow = {
  card: {
    shadowColor: "#173e77",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const
