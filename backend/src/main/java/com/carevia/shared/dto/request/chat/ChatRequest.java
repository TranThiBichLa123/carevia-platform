package com.carevia.shared.dto.request.chat;

import com.carevia.core.domain.chat.ChatMessage.MessageType;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Payload gửi lên qua REST.
 * KHÔNG có sender / participantType / status: server tự lấy từ tài khoản đăng nhập.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatRequest {

    @NotNull(message = "conversationId không được để trống")
    private Long conversationId;

    @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
    private String content;

    @Builder.Default
    private MessageType type = MessageType.CHAT;

    /** id tạm do FE sinh ra, backend trả lại nguyên vẹn để FE ghép với tin optimistic */
    private String clientTempId;

    @Valid
    @Size(max = 5, message = "Mỗi tin nhắn tối đa 5 file đính kèm")
    private List<AttachmentRequest> attachments;

    /** Phải có nội dung chữ hoặc ít nhất 1 file đính kèm */
    @JsonIgnore
    @AssertTrue(message = "Tin nhắn phải có nội dung hoặc file đính kèm")
    public boolean isContentOrAttachmentPresent() {
        boolean hasText = content != null && !content.isBlank();
        boolean hasFile = attachments != null && !attachments.isEmpty();
        return hasText || hasFile;
    }
}