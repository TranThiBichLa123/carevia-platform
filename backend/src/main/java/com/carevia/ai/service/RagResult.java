package com.carevia.ai.service;

import com.carevia.ai.dto.RagCitationResponse;
import com.carevia.shared.constant.aichatbot.AiResponseType;

import java.util.List;

public record RagResult(
        boolean grounded,
        String answer,
        AiResponseType responseType,
        List<RagCitationResponse> citations,
        boolean usedGemini,
        String modelName,
        String promptVersion,
        int latencyMs
) {
}
