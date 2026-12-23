import AsyncStorage from "@react-native-async-storage/async-storage"
import axios from "axios"
import { router } from "expo-router"
import { create } from "zustand"
import { ENV } from "@/config/env"
import { authApi } from "@/services/api/auth.api"
import { tokenStorage } from "@/services/api/session"
import { cartApi, wishlistApi } from "@/services/api/shopping.api"
import { notificationApi } from "@/services/api/engagement.api"
import type { Me } from "@/services/api/types"

type SessionStatus = "loading" | "authenticated" | "guest"

type SessionState = {
  status: SessionStatus
  user: Me | null
  cartCount: number
  unreadCount: number
  wishlistIds: number[]
  hydrate: () => Promise<void>
  signIn: (login: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshMe: () => Promise<void>
  refreshCounters: () => Promise<void>
  setCartCount: (count: number) => void
  setUnreadCount: (count: number) => void
  toggleWishlist: (deviceId: number) => Promise<boolean>
}

async function cacheUser(user: Me | null) {
  try {
    if (user) await AsyncStorage.setItem(ENV.USER_KEY, JSON.stringify(user))
    else await AsyncStorage.removeItem(ENV.USER_KEY)
  } catch {
    // bỏ qua
  }
}

async function readCachedUser(): Promise<Me | null> {
  try {
    const raw = await AsyncStorage.getItem(ENV.USER_KEY)
    return raw ? (JSON.parse(raw) as Me) : null
  } catch {
    return null
  }
}

const signedOutState = {
  status: "guest" as const,
  user: null,
  cartCount: 0,
  unreadCount: 0,
  wishlistIds: [],
}

export const useSession = create<SessionState>((set, get) => ({
  status: "loading",
  user: null,
  cartCount: 0,
  unreadCount: 0,
  wishlistIds: [],

  async hydrate() {
    const { accessToken } = await tokenStorage.load()
    if (!accessToken) {
      set(signedOutState)
      return
    }
    try {
      const user = await authApi.me()
      await cacheUser(user)
      set({ status: "authenticated", user })
      void get().refreshCounters()
    } catch (error) {
      // Mất mạng: vẫn cho vào app bằng thông tin đã lưu
      if (axios.isAxiosError(error) && !error.response) {
        const cached = await readCachedUser()
        if (cached) {
          set({ status: "authenticated", user: cached })
          return
        }
      }
      await tokenStorage.clear()
      set(signedOutState)
    }
  },

  async signIn(login, password) {
    const result = await authApi.login(login, password)
    if (result.user?.role && result.user.role !== "CLIENT") {
      throw new Error(
        "Ứng dụng di động dành cho khách hàng. Tài khoản nhân viên/quản trị vui lòng dùng bản web.",
      )
    }
    await tokenStorage.set({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    })
    const user = await authApi.me()
    await cacheUser(user)
    set({ status: "authenticated", user })
    void get().refreshCounters()
  },

  async signOut() {
    const { refreshToken } = tokenStorage.get()
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken)
      } catch {
        // token có thể đã hết hạn — vẫn đăng xuất cục bộ
      }
    }
    await tokenStorage.clear()
    set(signedOutState)
  },

  async refreshMe() {
    if (!tokenStorage.get().accessToken) return
    const user = await authApi.me()
    await cacheUser(user)
    set({ user })
  },

  async refreshCounters() {
    if (!tokenStorage.get().accessToken) return
    const [cart, unread, ids] = await Promise.allSettled([
      cartApi.get(),
      notificationApi.unreadCount(),
      wishlistApi.ids(),
    ])
    set({
      ...(cart.status === "fulfilled" ? { cartCount: cart.value?.totalItems ?? 0 } : {}),
      ...(unread.status === "fulfilled" ? { unreadCount: unread.value } : {}),
      ...(ids.status === "fulfilled" ? { wishlistIds: ids.value.map(Number) } : {}),
    })
  },

  setCartCount: (count) => set({ cartCount: count }),
  setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),

  async toggleWishlist(deviceId) {
    const current = get().wishlistIds
    const liked = current.includes(deviceId)
    set({
      wishlistIds: liked
        ? current.filter((id) => id !== deviceId)
        : [...current, deviceId],
    })
    try {
      if (liked) await wishlistApi.remove(deviceId)
      else await wishlistApi.add(deviceId)
      return !liked
    } catch (error) {
      set({ wishlistIds: current })
      throw error
    }
  },
}))

// Khi refresh token hết hạn → về trạng thái khách
tokenStorage.onExpired(() => {
  useSession.setState(signedOutState)
  void cacheUser(null)
})

/** Trả về true nếu đã đăng nhập; nếu chưa sẽ mở màn hình đăng nhập */
export function requireAuth() {
  if (useSession.getState().status === "authenticated") return true
  router.push("/(auth)/login")
  return false
}
