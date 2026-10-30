package com.carevia.shared.dto.request.chat;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Shop gửi thẻ voucher vào cuộc trò chuyện (chỉ nhân viên brand) */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoucherMessageRequest {

    @NotNull(message = "conversationId không được để trống")
    private Long conversationId;

    @NotNull(message = "voucherId không được để trống")
    private Long voucherId;

    @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
    private String content;

    private String clientTempId;
}
