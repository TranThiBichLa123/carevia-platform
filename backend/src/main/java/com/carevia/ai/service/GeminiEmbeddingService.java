package com.carevia.ai.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class GeminiEmbeddingService {

    private final RestClient restClient;
    private final String apiKey;
    private final String embeddingModel;
    private final boolean enabled;

    public GeminiEmbeddingService(
            RestClient.Builder builder,
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.embedding-model:text-embedding-004}") String embeddingModel,
            @Value("${rag.embedding.enabled:true}") boolean enabled
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.embeddingModel = embeddingModel;
        this.enabled = enabled;
        this.restClient = builder
                .baseUrl("https://generativelanguage.googleapis.com")
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    public List<Double> embedDocument(String title, String content) {
        return embed(content, "RETRIEVAL_DOCUMENT", title);
    }

    public List<Double> embedQuery(String query) {
        return embed(query, "RETRIEVAL_QUERY", null);
    }

    public String getEmbeddingModel() {
        return embeddingModel;
    }

    public boolean isEnabled() {
        return enabled && !apiKey.isBlank();
    }

    private List<Double> embed(String text, String taskType, String title) {
        if (!isEnabled() || text == null || text.isBlank()) {
            return List.of();
        }

        Map<String, Object> requestBody = new LinkedHashMap<>();
        requestBody.put("model", "models/" + embeddingModel);
        requestBody.put("content", Map.of(
                "parts", List.of(Map.of("text", text))
        ));
        requestBody.put("taskType", taskType);
        if (title != null && !title.isBlank()) {
            requestBody.put("title", title);
        }

        try {
            Map<?, ?> response = restClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v1beta/models/{model}:embedContent")
                            .queryParam("key", apiKey)
                            .build(embeddingModel))
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);

            return extractValues(response);
        } catch (Exception e) {
            log.warn("Gemini embedding unavailable ({}): {}. Falling back to keyword retrieval.",
                    e.getClass().getSimpleName(), e.getMessage());
            return List.of();
        }
    }

    private List<Double> extractValues(Map<?, ?> response) {
        if (response == null) {
            return List.of();
        }

        Object embeddingObj = response.get("embedding");
        if (!(embeddingObj instanceof Map<?, ?> embeddingMap)) {
            return List.of();
        }

        Object valuesObj = embeddingMap.get("values");
        if (!(valuesObj instanceof List<?> rawValues) || rawValues.isEmpty()) {
            return List.of();
        }

        List<Double> vector = new ArrayList<>(rawValues.size());
        for (Object value : rawValues) {
            if (value instanceof Number number) {
                vector.add(number.doubleValue());
            }
        }
        return vector;
    }

    public static double cosineSimilarity(List<Double> a, List<Double> b) {
        if (a == null || b == null || a.isEmpty() || b.isEmpty() || a.size() != b.size()) {
            return 0.0;
        }

        double dot = 0.0;
        double normA = 0.0;
        double normB = 0.0;

        for (int i = 0; i < a.size(); i++) {
            double va = a.get(i) != null ? a.get(i) : 0.0;
            double vb = b.get(i) != null ? b.get(i) : 0.0;
            dot += va * vb;
            normA += va * va;
            normB += vb * vb;
        }

        if (normA == 0.0 || normB == 0.0) {
            return 0.0;
        }

        return dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}
