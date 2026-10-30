package com.carevia.shared.dto.request.chat;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Gửi 1-5 thẻ sản phẩm vào cuộc trò chuyện */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductMessageRequest {

    @NotNull(message = "conversationId không được để trống")
    private Long conversationId;

    @NotEmpty(message = "Phải chọn ít nhất 1 sản phẩm")
    @Size(max = 5, message = "Mỗi tin nhắn tối đa 5 sản phẩm")
    private List<Long> deviceIds;

    @Size(max = 2000, message = "Tin nhắn tối đa 2000 ký tự")
    private String content;

    /** id tạm do FE sinh ra để ghép tin optimistic */
    private String clientTempId;
}
