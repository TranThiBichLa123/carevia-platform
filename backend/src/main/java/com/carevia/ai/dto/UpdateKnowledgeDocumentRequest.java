package com.carevia.ai.dto;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;

@Getter
@Setter
public class UpdateKnowledgeDocumentRequest {

    @Size(max = 255, message = "Tiêu đề tài liệu không được vượt quá 255 ký tự")
    private String title;

    private KnowledgeDocumentType documentType;

    private String content;

    private Long brandId;

    @Size(max = 1000, message = "Đường dẫn nguồn không được vượt quá 1000 ký tự")
    private String sourceUrl;

    @Size(max = 50, message = "Phiên bản không được vượt quá 50 ký tự")
    private String version;

    private KnowledgeDocumentStatus status;

    private OffsetDateTime effectiveFrom;

    private OffsetDateTime effectiveTo;
}
