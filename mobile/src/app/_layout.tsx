import { Stack } from "expo-router"
import { useEffect } from "react"
import { useSession } from "@/lib/store"

export default function RootLayout() {
  const hydrate = useSession((state) => state.hydrate)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  return (
    <Stack
      screenOptions={{
        animation: "slide_from_right",
        headerShown: false,
      }}
    />
  )
}
