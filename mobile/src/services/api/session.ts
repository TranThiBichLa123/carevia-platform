import AsyncStorage from "@react-native-async-storage/async-storage"
import { ENV } from "@/config/env"

type Tokens = { accessToken: string | null; refreshToken: string | null }

let tokens: Tokens = { accessToken: null, refreshToken: null }
const expiredListeners = new Set<() => void>()

export const tokenStorage = {
  get: () => tokens,

  async load() {
    try {
      const [[, accessToken], [, refreshToken]] = await AsyncStorage.multiGet([
        ENV.TOKEN_KEY,
        ENV.REFRESH_TOKEN_KEY,
      ])
      tokens = { accessToken, refreshToken }
    } catch {
      tokens = { accessToken: null, refreshToken: null }
    }
    return tokens
  },

  async set(next: { accessToken: string; refreshToken: string }) {
    tokens = next
    try {
      await AsyncStorage.multiSet([
        [ENV.TOKEN_KEY, next.accessToken],
        [ENV.REFRESH_TOKEN_KEY, next.refreshToken],
      ])
    } catch {
      // Bộ nhớ máy lỗi: vẫn giữ token trong RAM cho phiên hiện tại
    }
  },

  async clear() {
    tokens = { accessToken: null, refreshToken: null }
    try {
      await AsyncStorage.multiRemove([
        ENV.TOKEN_KEY,
        ENV.REFRESH_TOKEN_KEY,
        ENV.USER_KEY,
      ])
    } catch {
      // bỏ qua
    }
  },

  /** Đăng ký callback khi refresh token hết hạn (bị đăng xuất) */
  onExpired(listener: () => void) {
    expiredListeners.add(listener)
    return () => {
      expiredListeners.delete(listener)
    }
  },

  notifyExpired() {
    expiredListeners.forEach((listener) => listener())
  },
}
