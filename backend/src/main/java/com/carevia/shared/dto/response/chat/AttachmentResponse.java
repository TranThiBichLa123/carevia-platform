package com.carevia.shared.dto.response.chat;

import com.carevia.core.domain.chat.AttachmentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttachmentResponse {
    private Long id;
    private AttachmentType type;
    private String url;
    private String fileName;
    private String mimeType;
    private Long fileSize; // byte
}