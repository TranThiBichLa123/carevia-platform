import { api, cleanParams, toPage } from "@/services/api/client"
import type {
  Cart,
  CreateOrderPayload,
  Device,
  Order,
  PageParams,
  PaymentVerifyResult,
  Refund,
  ZaloPayCreateResult,
} from "@/services/api/types"

export const cartApi = {
  async get() {
    const { data } = await api.get<Cart>("/cart")
    return data
  },

  async add(deviceId: number, quantity = 1) {
    const { data } = await api.post<Cart>("/cart/items", null, {
      params: { deviceId, quantity },
    })
    return data
  },

  async updateQuantity(deviceId: number, quantity: number) {
    const { data } = await api.put<Cart>(`/cart/items/${deviceId}`, null, {
      params: { quantity },
    })
    return data
  },

  async remove(deviceId: number) {
    const { data } = await api.delete<Cart>(`/cart/items/${deviceId}`)
    return data
  },

  async clear() {
    const { data } = await api.delete<Cart>("/cart/clear")
    return data
  },
}

export const wishlistApi = {
  async list() {
    const { data } = await api.get<Device[]>("/wishlist")
    return data ?? []
  },

  async ids() {
    const { data } = await api.get<number[]>("/wishlist/ids")
    return data ?? []
  },

  async add(deviceId: number) {
    await api.post(`/wishlist/${deviceId}`)
  },

  async remove(deviceId: number) {
    await api.delete(`/wishlist/${deviceId}`)
  },
}

export const orderApi = {
  async create(payload: CreateOrderPayload) {
    const { data } = await api.post<Order>("/orders", payload)
    return data
  },

  /** Backend lấy lại sản phẩm từ giỏ hàng và xóa giỏ sau khi tạo đơn */
  async createFromCart(payload: CreateOrderPayload) {
    const { data } = await api.post<Order>("/orders/from-cart", payload)
    return data
  },

  async mine(params: PageParams = {}) {
    const { data } = await api.get("/orders/my", {
      params: cleanParams({ size: 50, sort: "createdAt,desc", ...params }),
    })
    return toPage<Order>(data)
  },

  async get(id: number | string) {
    const { data } = await api.get<Order>(`/orders/${id}`)
    return data
  },

  async cancel(id: number, reason: string) {
    const { data } = await api.put<Order>(`/orders/${id}/cancel`, null, {
      params: { reason },
    })
    return data
  },
}

export const paymentApi = {
  async createZaloPay(orderId: number, redirectUrl?: string) {
    const { data } = await api.post<ZaloPayCreateResult>("/payments/zalopay/create", {
      orderId,
      ...(redirectUrl ? { redirectUrl } : {}),
    })
    return data
  },

  async verifyZaloPay(orderId: number | string) {
    const { data } = await api.get<PaymentVerifyResult>(
      `/payments/zalopay/verify/${orderId}`,
    )
    return data
  },
}

export const refundApi = {
  async mine() {
    const { data } = await api.get<Refund[]>("/refunds/my")
    return data ?? []
  },

  async byOrder(orderId: number | string) {
    const { data } = await api.get<Refund[]>(`/refunds/order/${orderId}`)
    return data ?? []
  },

  async requestReturn(orderId: number, reason: string) {
    const { data } = await api.post<Refund>(`/refunds/order/${orderId}/return`, null, {
      params: { reason },
    })
    return data
  },
}
