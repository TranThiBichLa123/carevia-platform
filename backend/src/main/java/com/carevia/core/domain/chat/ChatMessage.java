package com.carevia.core.domain.chat;

import lombok.*;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ChatMessage {

    private Long conversationId;
    private String content;
    private Long senderId;
    private MessageType type;
    private MessageSender senderType;
    private MessageStatus status;

    public enum MessageType {
        CHAT, LEAVE, JOIN
    }

}
