import apiClient from "@/lib/api/api-client";

export type ConversationStatus = "OPEN" | "PENDING" | "RESOLVED";

export interface ChatConversation {
  id: number;
  clientId: number;
  clientName: string;
  clientAvatar: string | null;
  brandId: number;
  brandName: string;
  brandAvatar: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  status: ConversationStatus;
  tags: string[];
  assignedStaffId: number | null;
  assignedStaffName: string | null;
}

export interface ProductCard {
  deviceId: number;
  name: string;
  slug: string | null;
  image: string | null;
  price: number;
  originalPrice: number | null;
  discountPercentage: number | null;
  stock: number;
  status: "AVAILABLE" | "OUT_OF_STOCK" | "MAINTENANCE" | "INACTIVE";
  available: boolean;
}

export interface OrderCard {
  orderId: number;
  orderCode: string;
  status: string;
  paymentStatus: string;
  totalAmount: number;
  totalItems: number;
  firstItemName: string | null;
  createdAt: string;
}

export interface VoucherCard {
  voucherId: number;
  code: string;
  description: string | null;
  voucherType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  minOrderValue: number | null;
  maxDiscount: number | null;
  endDate: string;
  valid: boolean;
}

export interface CannedReply {
  id: number;
  title: string;
  content: string;
  createdAt: string;
}

export type ChatMessageType = "CHAT" | "LEAVE" | "JOIN" | "PRODUCT" | "ORDER" | "VOUCHER";

export interface ChatMessage {
  id: number;
  conversationId: number;
  sender: "CLIENT" | "BRAND";
  senderId: number;
  content: string;
  type?: ChatMessageType;
  status: "SENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  createdAt: string;
  attachments: Array<{
    id: number;
    type: "IMAGE" | "FILE" | "VIDEO";
    url: string;
    fileName: string | null;
    mimeType: string | null;
    fileSize: number | null;
  }>;
  products?: ProductCard[] | null;
  order?: OrderCard | null;
  voucher?: VoucherCard | null;
}

export interface ProductSearchFilter {
  keyword?: string;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: number;
  inStockOnly?: boolean;
}

export const chatApi = {
  async getConversations(status?: ConversationStatus): Promise<ChatConversation[]> {
    const response = await apiClient.get("/chat/conversations", {
      params: status ? { status } : undefined,
    });
    return response.data;
  },

  async openConversation(brandId: number): Promise<ChatConversation> {
    const response = await apiClient.post("/chat/conversations", null, {
      params: { brandId },
    });
    return response.data;
  },

  async updateConversation(
    conversationId: number,
    payload: {
      status?: ConversationStatus;
      tags?: string[];
      assignedStaffId?: number;
      clearAssignedStaff?: boolean;
    }
  ): Promise<ChatConversation> {
    const response = await apiClient.patch(
      `/chat/conversations/${conversationId}`,
      payload
    );
    return response.data;
  },

  async getMessages(conversationId: number): Promise<ChatMessage[]> {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/messages`
    );
    return response.data;
  },

  async sendMessage(
    conversationId: number,
    content: string
  ): Promise<ChatMessage> {
    const response = await apiClient.post("/chat/messages", {
      conversationId,
      content,
      type: "CHAT",
    });
    return response.data;
  },

  async searchProducts(
    brandId: number,
    filter: ProductSearchFilter = {}
  ): Promise<ProductCard[]> {
    const response = await apiClient.get("/chat/products/search", {
      params: {
        brandId,
        keyword: filter.keyword || undefined,
        minPrice: filter.minPrice ?? undefined,
        maxPrice: filter.maxPrice ?? undefined,
        categoryId: filter.categoryId ?? undefined,
        inStockOnly: filter.inStockOnly ?? undefined,
      },
    });
    return response.data;
  },

  async sendProductMessage(
    conversationId: number,
    deviceIds: number[],
    content?: string
  ): Promise<ChatMessage> {
    const response = await apiClient.post("/chat/messages/products", {
      conversationId,
      deviceIds,
      content,
    });
    return response.data;
  },

  async listConversationOrders(conversationId: number): Promise<OrderCard[]> {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/orders`
    );
    return response.data;
  },

  async sendOrderMessage(
    conversationId: number,
    orderId: number,
    content?: string
  ): Promise<ChatMessage> {
    const response = await apiClient.post("/chat/messages/orders", {
      conversationId,
      orderId,
      content,
    });
    return response.data;
  },

  async listSendableVouchers(conversationId: number): Promise<VoucherCard[]> {
    const response = await apiClient.get(
      `/chat/conversations/${conversationId}/vouchers`
    );
    return response.data;
  },

  async sendVoucherMessage(
    conversationId: number,
    voucherId: number,
    content?: string
  ): Promise<ChatMessage> {
    const response = await apiClient.post("/chat/messages/vouchers", {
      conversationId,
      voucherId,
      content,
    });
    return response.data;
  },

  async listCannedReplies(): Promise<CannedReply[]> {
    const response = await apiClient.get("/chat/canned-replies");
    return response.data;
  },

  async createCannedReply(title: string, content: string): Promise<CannedReply> {
    const response = await apiClient.post("/chat/canned-replies", { title, content });
    return response.data;
  },

  async deleteCannedReply(replyId: number): Promise<void> {
    await apiClient.delete(`/chat/canned-replies/${replyId}`);
  },
};
