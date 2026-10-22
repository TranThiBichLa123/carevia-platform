import {MessageSender} from "@/types_enum/chat/MessageSender";
import {MessageStatus} from "@/types_enum/chat/MessageStatus";
//cau truc cua mot dong tin nhan trong cuoc tro chuyen
export interface Message {
    id: number;
    conversationId: number;
    sender: MessageSender;
    content: string;
    status: MessageStatus;
    createdAt: string;
    // updatedAt: string;
}