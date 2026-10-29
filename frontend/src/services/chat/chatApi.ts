import apiClient from "@/lib/api/api-client";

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
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  sender: "CLIENT" | "BRAND";
  senderId: number;
  content: string;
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
}

export const chatApi = {
  async getConversations(): Promise<ChatConversation[]> {
    const response = await apiClient.get("/chat/conversations");
    return response.data;
  },

  async openConversation(brandId: number): Promise<ChatConversation> {
    const response = await apiClient.post("/chat/conversations", null, {
      params: { brandId },
    });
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
};
