package com.carevia.ai.service;

import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.ai.entity.KnowledgeDocument;
import com.carevia.ai.repository.KnowledgeChunkRepository;
import com.carevia.ai.repository.KnowledgeDocumentRepository;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.*;

@Service
public class KnowledgeSearchService {

    private static final Set<String> STOP_WORDS = Set.of(
            "la", "gi", "cua", "cho", "toi", "minh", "ve", "co", "khong",
            "nhu", "the", "nao", "carevia", "va", "voi", "cac", "nhung",
            "mot", "duoc", "trong", "khi", "neu", "thi", "den", "tu", "nay",
            "do", "ban", "anh", "chi", "em", "hoi", "xin", "hay", "ra", "sao",
            "tai", "vi", "bao", "nhieu", "may", "can", "muon", "lam", "de"
    );

    private final KnowledgeDocumentRepository knowledgeDocumentRepository;
    private final KnowledgeChunkRepository knowledgeChunkRepository;
    private final TextChunkingService textChunkingService;
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final int defaultTopK;
    private final double semanticWeight;
    private final double defaultMinScore;

    @Autowired
    public KnowledgeSearchService(
            KnowledgeDocumentRepository knowledgeDocumentRepository,
            KnowledgeChunkRepository knowledgeChunkRepository,
            TextChunkingService textChunkingService,
            GeminiEmbeddingService geminiEmbeddingService,
            @Value("${rag.top-k:5}") int defaultTopK,
            @Value("${rag.semantic-weight:0.65}") double semanticWeight,
            @Value("${rag.min-score:0.20}") double defaultMinScore
    ) {
        this.knowledgeDocumentRepository = knowledgeDocumentRepository;
        this.knowledgeChunkRepository = knowledgeChunkRepository;
        this.textChunkingService = textChunkingService;
        this.geminiEmbeddingService = geminiEmbeddingService;
        this.defaultTopK = Math.max(1, defaultTopK);
        this.semanticWeight = Math.max(0.0, Math.min(1.0, semanticWeight));
        this.defaultMinScore = defaultMinScore;
    }

    @Transactional(readOnly = true)
    public List<KnowledgeDocument> search(String query) {
        List<RetrievedChunk> chunks = retrieveRelevantChunks(query, null, null, defaultTopK, defaultMinScore);
        Map<Long, KnowledgeDocument> distinctDocs = new LinkedHashMap<>();
        for (RetrievedChunk rc : chunks) {
            KnowledgeDocument doc = rc.chunk().getDocument();
            if (doc != null && doc.getId() != null) {
                distinctDocs.putIfAbsent(doc.getId(), doc);
            }
        }
        return new ArrayList<>(distinctDocs.values());
    }

    @Transactional(readOnly = true)
    public List<RetrievedChunk> retrieveRelevantChunks(
            String query,
            KnowledgeDocumentType preferredTopic,
            Long brandId,
            int topK,
            double minScore
    ) {
        if (query == null || query.isBlank()) {
            return List.of();
        }

        OffsetDateTime now = OffsetDateTime.now();
        List<KnowledgeChunk> candidates = loadCandidateChunks(now, brandId);
        if (candidates.isEmpty()) {
            return List.of();
        }

        List<Double> queryEmbedding = geminiEmbeddingService.embedQuery(query);
        String normalizedQuery = KnowledgeIntentDetector.normalizeVietnamese(query);
        List<String> queryTokens = extractNormalizedTokens(normalizedQuery);
        List<String> queryBigrams = extractBigrams(queryTokens);

        List<RetrievedChunk> scored = new ArrayList<>();
        for (KnowledgeChunk chunk : candidates) {
            double keywordScore = computeKeywordScore(
                    chunk,
                    normalizedQuery,
                    queryTokens,
                    queryBigrams,
                    preferredTopic
            );

            double semanticScore = -1.0;
            List<Double> chunkEmbedding = chunk.getEmbedding();
            if (!queryEmbedding.isEmpty()
                    && chunkEmbedding != null
                    && chunkEmbedding.size() == queryEmbedding.size()) {
                semanticScore = Math.max(0.0, GeminiEmbeddingService.cosineSimilarity(queryEmbedding, chunkEmbedding));
            }

            double finalScore;
            if (semanticScore >= 0.0) {
                finalScore = semanticWeight * semanticScore + (1.0 - semanticWeight) * keywordScore;
            } else {
                finalScore = keywordScore;
            }

            if (finalScore >= minScore) {
                scored.add(new RetrievedChunk(chunk, semanticScore, keywordScore, finalScore));
            }
        }

        scored.sort(Comparator.comparingDouble(RetrievedChunk::finalScore).reversed());
        return scored.stream().limit(Math.max(1, topK)).toList();
    }

    private List<KnowledgeChunk> loadCandidateChunks(OffsetDateTime now, Long brandId) {
        List<KnowledgeChunk> persisted = knowledgeChunkRepository.findPublishedEffectiveChunks(
                KnowledgeDocumentStatus.PUBLISHED, now, brandId);

        Set<Long> indexedDocIds = new HashSet<>();
        for (KnowledgeChunk chunk : persisted) {
            if (chunk.getDocument() != null && chunk.getDocument().getId() != null) {
                indexedDocIds.add(chunk.getDocument().getId());
            }
        }

        List<KnowledgeChunk> allCandidates = new ArrayList<>(persisted);

        // Fallback for PUBLISHED documents seeded directly via SQL without persisted chunks yet
        List<KnowledgeDocument> publishedDocs = knowledgeDocumentRepository.findPublishedEffectiveDocuments(
                KnowledgeDocumentStatus.PUBLISHED, now, brandId);
        for (KnowledgeDocument doc : publishedDocs) {
            if (doc.getId() != null && indexedDocIds.contains(doc.getId())) {
                continue;
            }
            allCandidates.addAll(buildEphemeralChunks(doc));
        }

        return allCandidates;
    }

    private List<KnowledgeChunk> buildEphemeralChunks(KnowledgeDocument doc) {
        List<String> pieces = textChunkingService.chunkText(doc.getContent());
        List<KnowledgeChunk> ephemeral = new ArrayList<>(pieces.size());
        for (int i = 0; i < pieces.size(); i++) {
            String piece = pieces.get(i);
            ephemeral.add(KnowledgeChunk.builder()
                    .document(doc)
                    .chunkIndex(i)
                    .content(piece)
                    .charCount(piece.length())
                    .tokenEstimate(textChunkingService.estimateTokens(piece))
                    .documentCode(doc.getDocumentCode())
                    .documentTitle(doc.getTitle())
                    .documentType(doc.getDocumentType())
                    .brandId(doc.getBrand() != null ? doc.getBrand().getId() : null)
                    .brandName(doc.getBrand() != null ? doc.getBrand().getName() : null)
                    .version(doc.getVersion())
                    .sourceUrl(doc.getSourceUrl())
                    .build());
        }
        return ephemeral;
    }

    private double computeKeywordScore(
            KnowledgeChunk chunk,
            String normalizedQuery,
            List<String> queryTokens,
            List<String> queryBigrams,
            KnowledgeDocumentType preferredTopic
    ) {
        String normContent = KnowledgeIntentDetector.normalizeVietnamese(chunk.getContent());
        String normTitle = KnowledgeIntentDetector.normalizeVietnamese(chunk.getDocumentTitle());
        String normCode = KnowledgeIntentDetector.normalizeVietnamese(chunk.getDocumentCode());

        double score = 0.0;

        if (!queryTokens.isEmpty()) {
            int contentHits = 0;
            int titleHits = 0;
            int codeHits = 0;
            for (String token : queryTokens) {
                if (normContent.contains(token)) {
                    contentHits++;
                }
                if (normTitle.contains(token)) {
                    titleHits++;
                }
                if (normCode.contains(token)) {
                    codeHits++;
                }
            }

            double contentRecall = (double) contentHits / queryTokens.size();
            double titleRecall = (double) titleHits / queryTokens.size();
            double codeRecall = (double) codeHits / queryTokens.size();

            score += 0.55 * contentRecall;
            score += 0.25 * titleRecall;
            score += 0.10 * codeRecall;
        }

        if (!queryBigrams.isEmpty()) {
            int bigramHits = 0;
            for (String bigram : queryBigrams) {
                if (normContent.contains(bigram) || normTitle.contains(bigram)) {
                    bigramHits++;
                }
            }
            score += 0.15 * ((double) bigramHits / queryBigrams.size());
        }

        if (normalizedQuery.length() >= 6 && (normContent.contains(normalizedQuery) || normTitle.contains(normalizedQuery))) {
            score += 0.15;
        }

        if (preferredTopic != null && preferredTopic == chunk.getDocumentType() && score > 0.0) {
            score += 0.08;
        }

        return Math.min(1.0, score);
    }

    private List<String> extractNormalizedTokens(String normalizedText) {
        if (normalizedText == null || normalizedText.isBlank()) {
            return List.of();
        }
        String cleaned = normalizedText.replaceAll("[^\\p{L}\\p{N}\\s]", " ");
        return Arrays.stream(cleaned.split("\\s+"))
                .filter(w -> !w.isBlank())
                .filter(w -> w.length() >= 2)
                .filter(w -> !STOP_WORDS.contains(w))
                .distinct()
                .toList();
    }

    private List<String> extractBigrams(List<String> tokens) {
        if (tokens.size() < 2) {
            return List.of();
        }
        List<String> bigrams = new ArrayList<>(tokens.size() - 1);
        for (int i = 0; i < tokens.size() - 1; i++) {
            bigrams.add(tokens.get(i) + " " + tokens.get(i + 1));
        }
        return bigrams;
    }
}
