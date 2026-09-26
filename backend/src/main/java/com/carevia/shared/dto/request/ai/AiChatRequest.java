package com.carevia.shared.dto.request.ai;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AiChatRequest {
    @NotBlank(message = "Nội dung câu hỏi không được để trống")
    private String message;
}