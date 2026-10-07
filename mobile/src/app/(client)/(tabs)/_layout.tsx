import { Ionicons } from "@expo/vector-icons"
import { Tabs } from "expo-router"
import { colors } from "@/constants/theme"

const icons = {
  home: ["home-outline", "home"],
  explore: ["compass-outline", "compass"],
  bookings: ["calendar-outline", "calendar"],
  messages: ["chatbubble-ellipses-outline", "chatbubble-ellipses"],
  profile: ["person-outline", "person"],
} as const

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarStyle: {
          height: 72,
          paddingTop: 7,
          paddingBottom: 9,
          borderTopColor: colors.border,
          backgroundColor: colors.background,
        },
        tabBarIcon: ({ color, focused, size }) => {
          const pair = icons[(route.name as keyof typeof icons)]
          return (
            <Ionicons
              color={color}
              name={pair?.[focused ? 1 : 0] ?? "ellipse-outline"}
              size={size}
            />
          )
        },
      })}
    >
      <Tabs.Screen name="home" options={{ title: "Trang chủ" }} />
      <Tabs.Screen name="explore" options={{ title: "Khám phá" }} />
      <Tabs.Screen name="bookings" options={{ title: "Lịch hẹn" }} />
      <Tabs.Screen name="messages" options={{ title: "Tin nhắn" }} />
      <Tabs.Screen name="profile" options={{ title: "Cá nhân" }} />
    </Tabs>
  )
}
