import { api, cleanParams, toPage } from "@/services/api/client"
import type {
  AiChatResponse,
  AppNotification,
  Booking,
  BookingStatus,
  ChatMessage,
  Conversation,
  CreateBookingPayload,
  OrderCard,
  PageParams,
  Session,
} from "@/services/api/types"

export const bookingApi = {
  async availableSessions(deviceId: number | string, fromDate?: string) {
    const { data } = await api.get<Session[]>("/bookings/sessions/available", {
      params: cleanParams({ deviceId, fromDate }),
    })
    return data ?? []
  },

  async create(payload: CreateBookingPayload) {
    const { data } = await api.post<Booking>("/bookings", payload)
    return data
  },

  async mine(status?: BookingStatus, params: PageParams = {}) {
    const { data } = await api.get("/bookings/my", {
      params: cleanParams({ status, size: 50, sort: "createdAt,desc", ...params }),
    })
    return toPage<Booking>(data)
  },

  async get(id: number | string) {
    const { data } = await api.get<Booking>(`/bookings/${id}`)
    return data
  },

  async cancel(id: number, reason: string) {
    const { data } = await api.put<Booking>(`/bookings/${id}/cancel`, null, {
      params: { reason },
    })
    return data
  },
}

export const notificationApi = {
  async list(unreadOnly = false, params: PageParams = {}) {
    const { data } = await api.get(unreadOnly ? "/notifications/unread" : "/notifications", {
      params: cleanParams({ size: 30, sort: "createdAt,desc", ...params }),
    })
    return toPage<AppNotification>(data)
  },

  async unreadCount() {
    const { data } = await api.get<number>("/notifications/unread-count")
    return Number(data) || 0
  },

  async markRead(id: number) {
    await api.put(`/notifications/${id}/read`)
  },

  async markAllRead() {
    await api.put("/notifications/read-all")
  },
}

export const chatApi = {
  async conversations() {
    const { data } = await api.get<Conversation[]>("/chat/conversations")
    return data ?? []
  },

  async open(brandId: number) {
    const { data } = await api.post<Conversation>("/chat/conversations", null, {
      params: { brandId },
    })
    return data
  },

  async messages(conversationId: number | string) {
    const { data } = await api.get<ChatMessage[]>(
      `/chat/conversations/${conversationId}/messages`,
    )
    return data ?? []
  },

  async orders(conversationId: number | string) {
    const { data } = await api.get<OrderCard[]>(
      `/chat/conversations/${conversationId}/orders`,
    )
    return data ?? []
  },

  async sendText(conversationId: number, content: string) {
    const { data } = await api.post<ChatMessage>("/chat/messages", {
      conversationId,
      content,
      type: "CHAT",
      clientTempId: `m-${Date.now()}`,
    })
    return data
  },

  async sendProducts(conversationId: number, deviceIds: number[], content?: string) {
    const { data } = await api.post<ChatMessage>("/chat/messages/products", {
      conversationId,
      deviceIds,
      content,
      clientTempId: `p-${Date.now()}`,
    })
    return data
  },

  async sendOrder(conversationId: number, orderId: number, content?: string) {
    const { data } = await api.post<ChatMessage>("/chat/messages/orders", {
      conversationId,
      orderId,
      content,
      clientTempId: `o-${Date.now()}`,
    })
    return data
  },
}

export const aiApi = {
  async chat(message: string, conversationId?: number) {
    const { data } = await api.post<AiChatResponse>(
      "/ai/chat",
      { message, conversationId },
      { timeout: 60000 },
    )
    return data
  },
}
