package com.carevia.shared.dto.response.chat;

import com.carevia.core.domain.chat.ChatMessage.MessageType;
import com.carevia.core.domain.chat.MessageSender;
import com.carevia.core.domain.chat.MessageStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** Tin nhắn trả về cho FE (REST và broadcast /topic/conversations/{id}) */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {

    private Long id;
    private Long conversationId;

    /** Ai gửi: CLIENT hay BRAND (server xác định từ tài khoản đăng nhập) */
    private MessageSender sender;
    private Long senderId;

    private String content;
    private MessageType type;
    private MessageStatus status;

    private List<AttachmentResponse> attachments;

    /** Thẻ sản phẩm khi type = PRODUCT */
    private List<ProductCardResponse> products;

    /** Thẻ đơn hàng khi type = ORDER */
    private OrderCardResponse order;

    /** Thẻ voucher khi type = VOUCHER */
    private VoucherCardResponse voucher;

    private Instant createdAt;

    /** Trả lại đúng giá trị FE gửi lên để FE thay tin optimistic bằng tin thật */
    private String clientTempId;
}