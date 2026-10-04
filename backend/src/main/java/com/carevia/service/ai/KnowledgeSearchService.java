package com.carevia.service.ai;

import com.carevia.core.domain.KnowledgeDocument;
import com.carevia.core.repository.KnowledgeDocumentRepository;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class KnowledgeSearchService {

    private final KnowledgeDocumentRepository knowledgeDocumentRepository;

    @Transactional(readOnly = true)
    public List<KnowledgeDocument> search(String query) {

        if (query == null || query.isBlank()) {
            return List.of();
        }

        Specification<KnowledgeDocument> spec = Specification
                .where(isPublished())
                .and(isCurrentlyEffective())
                .and(matchesQuery(query));

        return knowledgeDocumentRepository
                .findAll(spec)
                .stream()
                .limit(5)
                .toList();
    }

    // =========================
    // STATUS
    // =========================

    private Specification<KnowledgeDocument> isPublished() {

        return (root, query, cb) -> cb.equal(
                root.get("status"),
                KnowledgeDocumentStatus.PUBLISHED);
    }

    // =========================
    // EFFECTIVE TIME
    // =========================

    private Specification<KnowledgeDocument> isCurrentlyEffective() {

        return (root, query, cb) -> {

            OffsetDateTime now = OffsetDateTime.now();

            return cb.and(

                    // effectiveFrom == null
                    // OR effectiveFrom <= now
                    cb.or(
                            cb.isNull(
                                    root.get("effectiveFrom")),
                            cb.lessThanOrEqualTo(
                                    root.get("effectiveFrom"),
                                    now)),

                    // effectiveTo == null
                    // OR effectiveTo >= now
                    cb.or(
                            cb.isNull(
                                    root.get("effectiveTo")),
                            cb.greaterThanOrEqualTo(
                                    root.get("effectiveTo"),
                                    now)));
        };
    }

    // =========================
    // KEYWORD SEARCH
    // =========================

    private Specification<KnowledgeDocument> matchesQuery(
            String searchQuery) {

        List<String> keywords = extractKeywords(searchQuery);

        if (keywords.isEmpty()) {
            return null;
        }

        return (root, query, cb) -> {

            var predicates = keywords
                    .stream()
                    .map(word -> {

                        String pattern = "%" + word + "%";

                        return cb.or(

                                cb.like(
                                        cb.lower(
                                                root.get("title")),
                                        pattern),

                                cb.like(
                                        cb.lower(
                                                root.get("content")),
                                        pattern),

                                cb.like(
                                        cb.lower(
                                                root.get("documentCode")),
                                        pattern));
                    })
                    .toArray(
                            jakarta.persistence.criteria.Predicate[]::new);

            /*
             * Chỉ cần document khớp ít nhất
             * một keyword.
             */
            return cb.or(predicates);
        };
    }

    private List<String> extractKeywords(String text) {

        if (text == null || text.isBlank()) {
            return List.of();
        }

        String normalized = text
                .toLowerCase()
                .replaceAll("[^\\p{L}\\p{N}\\s]", " ");

        List<String> stopWords = List.of(
                "là",
                "gì",
                "của",
                "cho",
                "tôi",
                "mình",
                "về",
                "có",
                "không",
                "như",
                "thế",
                "nào",
                "carevia");

        return List.of(
                normalized.split("\\s+"))
                .stream()
                .filter(word -> !word.isBlank())
                .filter(word -> word.length() >= 2)
                .filter(word -> !stopWords.contains(word))
                .distinct()
                .toList();
    }

}