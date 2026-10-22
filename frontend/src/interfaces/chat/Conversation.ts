import {ParticipantType} from "../../types_enum/chat/ParticipantType";
//cau truc cua mot cuoc tro chuyen (thanh ben trai)
export interface Conversation {
    id: number;
    participantType: ParticipantType;
    participantId: number;
    participantName: string;
    participantAvatar: string;
    unreadCount: number;
    lastMessage: string;
    lastMessageTime: string;
    online: boolean;
}