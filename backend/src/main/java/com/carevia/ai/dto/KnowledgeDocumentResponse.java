package com.carevia.ai.dto;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.OffsetDateTime;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KnowledgeDocumentResponse {

    private Long id;
    private String documentCode;
    private String title;
    private KnowledgeDocumentType documentType;
    private String content;
    private Long brandId;
    private String brandName;
    private String sourceUrl;
    private String version;
    private KnowledgeDocumentStatus status;
    private OffsetDateTime effectiveFrom;
    private OffsetDateTime effectiveTo;
    private long chunkCount;
    private long embeddedChunkCount;
    private Instant createdAt;
    private Instant updatedAt;
}
