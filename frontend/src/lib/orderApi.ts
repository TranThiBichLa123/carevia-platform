import apiClient from "@/services/apiClient";

type ApiError = {
  response?: {
    data?: {
      message?: string;
    };
  };
};

type RawOrderItem = Partial<OrderItemInfo> & {
  deviceId?: number | string;
  deviceName?: string;
  unitPrice?: number;
  deviceImage?: string;
};

type RawOrder = Partial<Order> & {
  id?: number | string;
  accountId?: number | string;
  totalAmount?: number;
  status?: string;
  paymentStatus?: string;
  paymentTransactionId?: string;
  updatedAt?: string;
  createdAt?: string;
  items?: RawOrderItem[];
};

const getErrorMessage = (error: unknown, fallback: string) => {
  const apiError = error as ApiError;
  return apiError.response?.data?.message || fallback;
};



// Định nghĩa lại các Status khớp với ràng buộc CHECK của Database
export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type PaymentStatus = 'INITIATED' | 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'CANCELLED';

// 1. Cập nhật interface OrderItemInfo để chứa cả hai cách đặt tên (alias)
export interface OrderItemInfo {
  id: number;
  deviceId: number;
  productId: string; // Thêm alias này
  deviceName: string;
  name: string;      // Thêm alias này
  deviceImage: string;
  image: string;     // Thêm alias này
  quantity: number;
  unitPrice: number;
  price: number;     // Thêm alias này
  subtotal: number;
}

export interface Order {
  id: number;
  _id: string;
  orderCode: string;
  accountId: number;
  userId: number;
  items: OrderItemInfo[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  total: number;
  status: OrderStatus; // Dùng kiểu Enum vừa định nghĩa
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentTransactionId: string; // Đây là trường quan trọng từ DB của bạn
  // Các trường ảo (Alias) để không bị lỗi UI cũ
  paidAt?: string;
  shippedAt?: string;
  completedAt?: string;
  shippingDeadlineAt?: string;
  autoCompleteAt?: string;
  paymentIntentId?: string;
  stripeSessionId?: string;

  voucherCode: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry: string;
  shippingPostalCode: string;
  customerNote: string;
  cancelReason?: string;
  refundStatus?: 'REQUESTED' | 'APPROVED' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderResponse {
  success: boolean;
  order: Order;
  message?: string;
}

export interface ShippingAddress {
  street: string;
  ward: string;
  district: string;
  city: string;
}

export interface CartItem {
  _id: string;
  id?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

const getToken = (): string | undefined => {
  if (typeof document === "undefined") return undefined;
  const cookies = document.cookie.split(";").reduce((acc, cookie) => {
    const [name, value] = cookie.trim().split("=");
    acc[name] = value;
    return acc;
  }, {} as Record<string, string>);
  return cookies.auth_token;
};

const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const normalizeOrder = (o: any): Order => ({
  ...o,
  id: Number(o.id) || 0,
  orderCode: o.orderCode || "",
  _id: String(o.id || ""),
  userId: Number(o.accountId || 0),
  total: o.totalAmount || 0,

  // Ép kiểu các Enum/String
  status: o.status as OrderStatus,
  paymentStatus: o.paymentStatus as PaymentStatus,

  // Ánh xạ các trường từ DB
  paymentIntentId: o.paymentTransactionId,
  stripeSessionId: o.paymentTransactionId,

  paidAt: o.paidAt || ((o.status === 'PAID' || o.paymentStatus === 'SUCCESS') ? o.updatedAt : undefined),
  shippedAt: o.shippedAt || undefined,
  completedAt: o.completedAt || undefined,
  shippingDeadlineAt: o.shippingDeadlineAt || undefined,
  autoCompleteAt: o.autoCompleteAt || undefined,

  createdAt: o.createdAt || new Date().toISOString(),
  updatedAt: o.updatedAt || o.createdAt || new Date().toISOString(),

  items: (o.items || []).map((item: any) => ({
    ...item,
    productId: String(item.deviceId || ""),
    name: item.deviceName || "",
    price: item.unitPrice || 0,
    image: item.deviceImage || ""
  })),
} as Order); // <-- THÊM DÒNG NÀY ĐỂ XÓA LỖI ĐỎ





export const createOrderFromCart = async (
  _token: string,
  cartItems: CartItem[],
  shippingAddress: ShippingAddress & { voucherCode?: string } // 🌟 Thêm kiểu giao thoa để chấp nhận voucherCode tại đây
): Promise<CreateOrderResponse> => {
  try {
    const res = await apiClient.post("/orders", {
      items: cartItems.map(item => ({ deviceId: Number(item._id ?? item.id), quantity: item.quantity })),
      shippingAddress: [shippingAddress.street, shippingAddress.ward, shippingAddress.district].filter(Boolean).join(', '),
      shippingCity: shippingAddress.city,
      shippingCountry: "",
      shippingPostalCode: "",
      paymentMethod: "ZALOPAY",
      voucherCode: shippingAddress.voucherCode || "", // 🌟 GỬI MÃ VOUCHER LÊN BACKEND BODY TẠI ĐÂY
    }, { headers: authHeaders() });
    return { success: true, order: normalizeOrder(res.data) };
  } catch (error: unknown) {
    return { success: false, order: {} as Order, message: getErrorMessage(error, "Failed to create order") };
  }
};

export const getUserOrders = async (_token: string): Promise<Order[]> => {
  try {
    const pageSize = 100;
    const maxPages = 20;
    const allOrders: Order[] = [];

    for (let page = 0; page < maxPages; page++) {
      const res = await apiClient.get("/orders/my", {
        headers: authHeaders(),
        params: { page, size: pageSize, sort: "createdAt,desc" },
      });
      const data = res.data;
      const items = data?.items || data?.content || data || [];
      if (!Array.isArray(items) || items.length === 0) {
        break;
      }
      allOrders.push(...items.map(normalizeOrder));

      const hasNext =
        typeof data?.hasNext === "boolean"
          ? data.hasNext
          : typeof data?.totalPages === "number"
            ? page + 1 < data.totalPages
            : false;
      if (!hasNext) {
        break;
      }
    }

    return allOrders;
  } catch (error) {
    console.error("Error fetching orders:", error);
    return [];
  }
};

export const getOrderById = async (orderId: string, _token: string): Promise<Order | null> => {
  try {
    const res = await apiClient.get(`/orders/${orderId}`, { headers: authHeaders() });
    return normalizeOrder(res.data);
  } catch (error) {
    console.error("Error fetching order:", error);
    return null;
  }
};

export const deleteOrder = async (orderId: string, _token: string): Promise<{ success: boolean; message?: string }> => {
  try {
    await apiClient.delete(`/orders/${orderId}`, { headers: authHeaders() });
    return { success: true, message: "Order deleted successfully" };
  } catch (error: unknown) {
    return { success: false, message: getErrorMessage(error, "Failed to delete order") };
  }
};

export const updateOrderStatus = async (
  orderId: string,
  status: string,
  _token: string
): Promise<{ success: boolean; order?: Order; message?: string }> => {
  try {
    const res = await apiClient.put(`/orders/${orderId}/status?status=${status}`, null, { headers: authHeaders() });
    return { success: true, order: normalizeOrder(res.data) };
  } catch (error: unknown) {
    return { success: false, message: getErrorMessage(error, "Failed to update order status") };
  }
};

export const PAYMENT_TIMEOUT_HOURS = 24;
export const PAID_SHIPPING_TIMEOUT_DAYS = 7;
export const SHIPPING_AUTO_COMPLETE_DAYS = 7;

export interface OrderDeadlineInfo {
  expired: boolean;
  daysLeft: number;
  hoursLeft: number;
  minutesLeft: number;
  deadlineAt: string;
}

export const getOrderDeadlineInfo = (
  deadlineIso?: string | null,
  fallbackBaseIso?: string | null,
  fallbackDays?: number
): OrderDeadlineInfo | null => {
  let deadlineMs = Number.NaN;
  if (deadlineIso) {
    deadlineMs = new Date(deadlineIso).getTime();
  } else if (fallbackBaseIso && typeof fallbackDays === "number") {
    const baseMs = new Date(fallbackBaseIso).getTime();
    if (!Number.isNaN(baseMs)) {
      deadlineMs = baseMs + fallbackDays * 24 * 60 * 60 * 1000;
    }
  }
  if (Number.isNaN(deadlineMs)) {
    return null;
  }
  const deadlineAt = new Date(deadlineMs).toISOString();
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) {
    return { expired: true, daysLeft: 0, hoursLeft: 0, minutesLeft: 0, deadlineAt };
  }
  const totalMinutes = Math.floor(remainingMs / (60 * 1000));
  const daysLeft = Math.floor(totalMinutes / (24 * 60));
  const hoursLeft = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutesLeft = totalMinutes % 60;
  return { expired: false, daysLeft, hoursLeft, minutesLeft, deadlineAt };
};

export const formatOrderDeadlineRemaining = (info: OrderDeadlineInfo): string => {
  if (info.daysLeft > 0) {
    return `${info.daysLeft} ngày ${info.hoursLeft} giờ`;
  }
  if (info.hoursLeft > 0) {
    return `${info.hoursLeft} giờ ${info.minutesLeft} phút`;
  }
  return `${Math.max(1, info.minutesLeft)} phút`;
};

export const confirmOrderReceived = async (
  orderId: string,
  _token: string
): Promise<{ success: boolean; order?: Order; message?: string }> => {
  try {
    const res = await apiClient.put(`/orders/${orderId}/confirm-received`, null, {
      headers: authHeaders(),
    });
    return { success: true, order: normalizeOrder(res.data) };
  } catch (error: unknown) {
    return { success: false, message: getErrorMessage(error, "Không thể xác nhận đã nhận hàng") };
  }
};

export const getPaymentDeadlineInfo = (createdAt?: string) => {
  if (!createdAt) {
    return { expired: false, hoursLeft: PAYMENT_TIMEOUT_HOURS, minutesLeft: 0 };
  }
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) {
    return { expired: false, hoursLeft: PAYMENT_TIMEOUT_HOURS, minutesLeft: 0 };
  }
  const remainingMs = createdMs + PAYMENT_TIMEOUT_HOURS * 60 * 60 * 1000 - Date.now();
  if (remainingMs <= 0) {
    return { expired: true, hoursLeft: 0, minutesLeft: 0 };
  }
  return {
    expired: false,
    hoursLeft: Math.floor(remainingMs / (60 * 60 * 1000)),
    minutesLeft: Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000)),
  };
};

export const cancelOrder = async (
  orderId: string,
  reason: string,
  _token: string,
  bankInfo?: {
    bankName?: string;
    bankAccountNumber?: string;
    bankAccountHolder?: string;
  },
  evidenceIds?: number[]
): Promise<{ success: boolean; order?: Order; message?: string }> => {
  try {
    const params = new URLSearchParams({ reason });
    if (bankInfo?.bankName?.trim()) params.set("bankName", bankInfo.bankName.trim());
    if (bankInfo?.bankAccountNumber?.trim()) {
      params.set("bankAccountNumber", bankInfo.bankAccountNumber.trim());
    }
    if (bankInfo?.bankAccountHolder?.trim()) {
      params.set("bankAccountHolder", bankInfo.bankAccountHolder.trim());
    }
    if (evidenceIds && evidenceIds.length > 0) {
      evidenceIds.forEach((id) => params.append("evidenceIds", String(id)));
    }
    const res = await apiClient.put(`/orders/${orderId}/cancel?${params.toString()}`, null, {
      headers: authHeaders(),
    });
    return { success: true, order: normalizeOrder(res.data) };
  } catch (error: unknown) {
    return { success: false, message: getErrorMessage(error, "Failed to cancel order") };
  }
};
