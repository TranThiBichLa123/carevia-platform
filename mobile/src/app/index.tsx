import { Redirect } from "expo-router"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { colors } from "@/constants/theme"
import { useSession } from "@/lib/store"

export default function IndexRoute() {
  const status = useSession((state) => state.status)

  if (status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    )
  }

  return (
    <Redirect href={status === "authenticated" ? "/(client)/(tabs)/home" : "/(auth)/welcome"} />
  )
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
})
