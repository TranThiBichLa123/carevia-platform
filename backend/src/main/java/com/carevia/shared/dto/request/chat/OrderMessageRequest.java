package com.carevia.shared.dto.request.chat;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Gửi thẻ đơn hàng vào cuộc trò chuyện */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderMessageRequest {

    @NotNull(message = "conversationId không được để trống")
    private Long conversationId;

    @NotNull(message = "orderId không được để trống")
    private Long orderId;

    @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
    private String content;

    private String clientTempId;
}
