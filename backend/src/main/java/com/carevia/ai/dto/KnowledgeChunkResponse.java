package com.carevia.ai.dto;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KnowledgeChunkResponse {

    private Long id;
    private Integer chunkIndex;
    private String content;
    private Integer charCount;
    private Integer tokenEstimate;
    private boolean hasEmbedding;
    private String embeddingModel;
    private String documentCode;
    private String documentTitle;
    private KnowledgeDocumentType documentType;
    private String brandName;
    private String version;
    private String sourceUrl;
}
