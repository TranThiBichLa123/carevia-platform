import axios, { AxiosError, InternalAxiosRequestConfig } from "axios"
import { ENV } from "@/config/env"
import { tokenStorage } from "@/services/api/session"
import type { LoginResponse, PageResponse } from "@/services/api/types"

export const API_BASE_URL = `${ENV.API_URL}/api/v1`

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: ENV.TIMEOUT,
  headers: { Accept: "application/json" },
})

api.interceptors.request.use((config) => {
  const { accessToken } = tokenStorage.get()
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// ---- Tự động làm mới access token khi nhận 401 ----
type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

const AUTH_PATHS = ["/auth/signin", "/auth/refresh", "/auth/register", "/auth/logout"]
let refreshing: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = tokenStorage.get()
  if (!refreshToken) return null

  try {
    const { data } = await axios.post<LoginResponse>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken, deviceInfo: "carevia-mobile" },
      { timeout: ENV.TIMEOUT },
    )
    await tokenStorage.set({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    })
    return data.accessToken
  } catch {
    return null
  }
}

api.interceptors.response.use(
  (response) => {
    const contentType = String(response.headers?.["content-type"] ?? "")
    if (
      contentType.includes("text/html") ||
      (typeof response.data === "string" && response.data.trimStart().startsWith("<"))
    ) {
      return Promise.reject(
        new Error(
          `Máy chủ tại ${ENV.API_URL} trả về HTML thay vì JSON API. Hãy bật Backend Spring Boot (cổng 8081) và chạy Expo ở cổng 8082.`,
        ),
      )
    }
    return response
  },
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    const status = error.response?.status
    const isAuthCall = AUTH_PATHS.some((path) => config?.url?.includes(path))

    if (status === 401 && config && !config._retry && !isAuthCall) {
      config._retry = true
      refreshing = refreshing ?? refreshAccessToken().finally(() => {
        refreshing = null
      })
      const newToken = await refreshing
      if (newToken) {
        config.headers.Authorization = `Bearer ${newToken}`
        return api(config)
      }
      if (tokenStorage.get().accessToken) {
        await tokenStorage.clear()
        tokenStorage.notifyExpired()
      }
    }
    return Promise.reject(error)
  },
)

// ---- Thông báo lỗi thân thiện ----
const MESSAGE_MAP: Record<string, string> = {
  "Bad credentials": "Email hoặc mật khẩu không đúng.",
  "Account email is not verified":
    "Tài khoản chưa xác minh email. Vui lòng kiểm tra hộp thư.",
  "Email is already in use!": "Email này đã được sử dụng.",
  "Login name already used!": "Tên đăng nhập đã tồn tại.",
  "Cart is empty": "Giỏ hàng đang trống.",
  "Voucher not found": "Mã giảm giá không tồn tại.",
  "Voucher is not valid": "Mã giảm giá không còn hiệu lực.",
  "Voucher is not valid or expired": "Mã giảm giá không hợp lệ hoặc đã hết hạn.",
  "You already have a booking for this session":
    "Bạn đã đặt lịch cho khung giờ này rồi.",
  "Only completed orders can be returned":
    "Chỉ đơn hàng đã hoàn thành mới có thể yêu cầu trả hàng.",
}

export function getErrorMessage(error: unknown, fallback = "Đã có lỗi xảy ra.") {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return `Không kết nối được máy chủ (${ENV.API_URL}). Hãy kiểm tra backend đang chạy và điện thoại cùng mạng.`
    }
    const data = error.response.data as
      | { message?: string; error?: string }
      | string
      | undefined
    const raw =
      typeof data === "string"
        ? data
        : data?.message || (error.response.status >= 500 ? undefined : data?.error)
    if (raw) {
      const known = Object.entries(MESSAGE_MAP).find(([key]) => raw.includes(key))
      return known ? known[1] : raw
    }
    if (error.response.status === 401) return "Phiên đăng nhập đã hết hạn."
    if (error.response.status === 403) return "Bạn không có quyền thực hiện thao tác này."
    if (error.response.status === 404) return "Không tìm thấy dữ liệu."
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

/** Đảm bảo luôn trả về mảng hợp lệ từ phản hồi API */
export function toArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === "object") {
    const source = data as Record<string, unknown>
    if (Array.isArray(source.items)) return source.items as T[]
    if (Array.isArray(source.content)) return source.content as T[]
    if (Array.isArray(source.data)) return source.data as T[]
  }
  return []
}

/** Chuẩn hóa dữ liệu phân trang (PageResponse hoặc Spring Page) */
export function toPage<T>(data: unknown): PageResponse<T> {
  if (Array.isArray(data)) {
    return {
      items: data as T[],
      page: 0,
      size: data.length,
      totalItems: data.length,
      totalPages: 1,
      hasNext: false,
      hasPrevious: false,
    }
  }
  const source = (data && typeof data === "object" ? data : {}) as Record<string, unknown>
  const rawItems = source.items ?? source.content
  const items = Array.isArray(rawItems) ? (rawItems as T[]) : []
  return {
    items,
    page: Number(source.page ?? source.number ?? 0),
    size: Number(source.size ?? items.length),
    totalItems: Number(source.totalItems ?? source.totalElements ?? items.length),
    totalPages: Number(source.totalPages ?? 1),
    hasNext: Boolean(source.hasNext ?? (source.last === false)),
    hasPrevious: Boolean(source.hasPrevious ?? (source.first === false)),
  }
}

/** Loại bỏ tham số rỗng trước khi gửi query string */
export function cleanParams<T extends Record<string, unknown>>(params: T) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  )
}
