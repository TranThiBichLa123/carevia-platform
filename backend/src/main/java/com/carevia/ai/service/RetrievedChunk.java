package com.carevia.ai.service;

import com.carevia.ai.entity.KnowledgeChunk;

public record RetrievedChunk(
        KnowledgeChunk chunk,
        double semanticScore,
        double keywordScore,
        double finalScore
) {
}
