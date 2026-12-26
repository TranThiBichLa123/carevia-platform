package com.carevia.ai.entity;

import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;

@Entity
@Table(
        name = "knowledge_chunks",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_knowledge_chunk_doc_index",
                        columnNames = { "document_id", "chunk_index" }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KnowledgeChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "document_id", nullable = false)
    private KnowledgeDocument document;

    @Column(name = "chunk_index", nullable = false)
    private Integer chunkIndex;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "char_count", nullable = false)
    private Integer charCount;

    @Column(name = "token_estimate", nullable = false)
    private Integer tokenEstimate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "embedding", columnDefinition = "jsonb")
    private List<Double> embedding;

    @Column(name = "embedding_model", length = 100)
    private String embeddingModel;

    // =========================
    // TRACEABILITY METADATA
    // =========================

    @Column(name = "document_code", nullable = false, length = 100)
    private String documentCode;

    @Column(name = "document_title", nullable = false, length = 255)
    private String documentTitle;

    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 30)
    private KnowledgeDocumentType documentType;

    @Column(name = "brand_id")
    private Long brandId;

    @Column(name = "brand_name", length = 255)
    private String brandName;

    @Column(name = "version", length = 50)
    private String version;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    // =========================
    // TIMESTAMPS
    // =========================

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
