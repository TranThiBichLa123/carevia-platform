package com.carevia.ai.repository;

import com.carevia.ai.entity.KnowledgeDocument;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface KnowledgeDocumentRepository
        extends JpaRepository<KnowledgeDocument, Long>,
                JpaSpecificationExecutor<KnowledgeDocument> {

    List<KnowledgeDocument> findByStatus(KnowledgeDocumentStatus status);

    Optional<KnowledgeDocument> findByDocumentCode(String documentCode);

    boolean existsByDocumentCode(String documentCode);

    List<KnowledgeDocument> findByBrand_Id(Long brandId);

    @Query("""
            SELECT d FROM KnowledgeDocument d
            LEFT JOIN FETCH d.brand
            WHERE d.status = :status
              AND (d.effectiveFrom IS NULL OR d.effectiveFrom <= :now)
              AND (d.effectiveTo IS NULL OR d.effectiveTo >= :now)
              AND (:brandId IS NULL OR d.brand IS NULL OR d.brand.id = :brandId)
            """)
    List<KnowledgeDocument> findPublishedEffectiveDocuments(
            @Param("status") KnowledgeDocumentStatus status,
            @Param("now") OffsetDateTime now,
            @Param("brandId") Long brandId
    );
}
