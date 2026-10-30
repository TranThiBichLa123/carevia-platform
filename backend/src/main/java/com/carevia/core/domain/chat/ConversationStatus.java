package com.carevia.core.domain.chat;

/**
 * Trạng thái xử lý của hội thoại (phía shop quản lý chăm sóc khách hàng).
 * OPEN: đang trao đổi bình thường
 * PENDING: khách vừa nhắn, chờ shop phản hồi
 * RESOLVED: nhân viên đã đánh dấu giải quyết xong
 */
public enum ConversationStatus {
    OPEN,
    PENDING,
    RESOLVED
}
