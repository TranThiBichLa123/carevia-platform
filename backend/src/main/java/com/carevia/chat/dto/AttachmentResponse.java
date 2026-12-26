package com.carevia.chat.dto;

import com.carevia.chat.entity.AttachmentType;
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