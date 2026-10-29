package com.carevia.shared.dto.response.chat;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConversationResponse {
    private Long id;
    private Long clientId;
    private String clientName;
    private String clientAvatar;
    private Long brandId;
    private String brandName;
    private String brandAvatar;
    private String lastMessage;
    private Instant lastMessageAt;
    private long unreadCount;
}
