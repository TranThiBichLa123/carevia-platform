import Constants from "expo-constants"
import { Platform } from "react-native"

const BACKEND_PORT = 8081

/**
 * Xác định địa chỉ backend.
 * 1. Ưu tiên biến môi trường EXPO_PUBLIC_API_URL (vd: http://192.168.1.10:8081).
 * 2. Khi chạy Expo Go / dev client: lấy IP máy đang chạy Metro (hostUri) để điện thoại
 *    trong cùng mạng LAN gọi được backend trên máy tính.
 * 3. Fallback: Android emulator dùng 10.0.2.2, còn lại dùng localhost.
 */
function resolveApiUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL
  if (fromEnv) return fromEnv.replace(/\/+$/, "")

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost

  const host = hostUri?.split(":")[0]
  if (host && host !== "localhost" && host !== "127.0.0.1") {
    return `http://${host}:${BACKEND_PORT}`
  }

  if (Platform.OS === "android") return `http://10.0.2.2:${BACKEND_PORT}`
  return `http://localhost:${BACKEND_PORT}`
}

export const ENV = {
  APP_NAME: process.env.EXPO_PUBLIC_APP_NAME || "Carevia-Mobile",
  API_URL: resolveApiUrl(),
  TOKEN_KEY: process.env.EXPO_PUBLIC_AUTH_TOKEN_KEY || "carevia_access_token",
  REFRESH_TOKEN_KEY:
    process.env.EXPO_PUBLIC_REFRESH_TOKEN_KEY || "carevia_refresh_token",
  USER_KEY: "carevia_user",
  TIMEOUT: Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 15000,
  /** Tài khoản client có sẵn trong backend/src/main/resources/db/seed.sql */
  DEMO_EMAIL: process.env.EXPO_PUBLIC_DEMO_EMAIL || "anh.nguyen@gmail.com",
  DEMO_PASSWORD: process.env.EXPO_PUBLIC_DEMO_PASSWORD || "password123",
}
