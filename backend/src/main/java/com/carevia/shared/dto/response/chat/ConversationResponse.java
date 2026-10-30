package com.carevia.shared.dto.response.chat;

import com.carevia.core.domain.chat.ConversationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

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

    /** Trạng thái xử lý: OPEN / PENDING / RESOLVED */
    private ConversationStatus status;

    /** Nhãn do nhân viên gắn */
    private List<String> tags;

    private Long assignedStaffId;
    private String assignedStaffName;
}
