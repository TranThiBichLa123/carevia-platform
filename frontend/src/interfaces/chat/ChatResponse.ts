import {Message} from "@/interfaces/chat/Message";
//du lieu tra ve khi lay duoc danh sach tin nhan cua mot cuoc tro chuyen
export interface ChatResponse {
    conversationId: number;
    messages: Message[];

    pagination: {
        currentPage: number;
        limit: number;
        totalPages: number;
        pageSize: number;
        hasNextPage: boolean;

    };
}