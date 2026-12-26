package com.carevia.ai.repository;

import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface KnowledgeChunkRepository extends JpaRepository<KnowledgeChunk, Long> {

    List<KnowledgeChunk> findByDocument_IdOrderByChunkIndexAsc(Long documentId);

    void deleteByDocument_Id(Long documentId);

    long countByDocument_Id(Long documentId);

    @Query("""
            SELECT c FROM KnowledgeChunk c
            JOIN FETCH c.document d
            LEFT JOIN FETCH d.brand
            WHERE d.status = :status
              AND (d.effectiveFrom IS NULL OR d.effectiveFrom <= :now)
              AND (d.effectiveTo IS NULL OR d.effectiveTo >= :now)
              AND (:brandId IS NULL OR d.brand IS NULL OR d.brand.id = :brandId)
            """)
    List<KnowledgeChunk> findPublishedEffectiveChunks(
            @Param("status") KnowledgeDocumentStatus status,
            @Param("now") OffsetDateTime now,
            @Param("brandId") Long brandId
    );
}
