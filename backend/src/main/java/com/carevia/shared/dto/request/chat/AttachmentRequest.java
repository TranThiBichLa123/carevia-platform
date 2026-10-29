package com.carevia.shared.dto.request.chat;

import com.carevia.core.domain.chat.AttachmentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** File đính kèm client gửi lên (file đã upload lên storage, ở đây chỉ gửi metadata + url) */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttachmentRequest {

    @NotNull(message = "type không được để trống")
    private AttachmentType type;

    @NotBlank(message = "url không được để trống")
    @Size(max = 2048, message = "url tối đa 2048 ký tự")
    private String url;

    @Size(max = 255, message = "Tên file tối đa 255 ký tự")
    private String fileName;

    @Size(max = 150, message = "MIME type tối đa 150 ký tự")
    private String mimeType; // ví dụ image/png

    @Positive(message = "Kích thước file phải lớn hơn 0")
    private Long fileSize;   // byte
}