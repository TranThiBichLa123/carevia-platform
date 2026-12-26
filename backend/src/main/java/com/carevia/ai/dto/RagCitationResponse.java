package com.carevia.ai.dto;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record RagCitationResponse(
        String documentCode,
        String title,
        KnowledgeDocumentType documentType,
        String brandName,
        String version,
        String sourceUrl,
        Integer chunkIndex,
        String excerpt,
        Double score
) {
}
