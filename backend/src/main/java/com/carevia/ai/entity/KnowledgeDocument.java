package com.carevia.ai.entity;


import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import com.carevia.shared.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import com.carevia.device.entity.Brand;

@Entity
@Table(name = "knowledge_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class KnowledgeDocument extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================
    // BRAND
    // =========================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id")
    private Brand brand;

    // =========================
    // DOCUMENT INFO
    // =========================

    @Column(
            name = "document_code",
            nullable = false,
            unique = true,
            length = 100
    )
    private String documentCode;

    @Column(
            name = "title",
            nullable = false,
            length = 255
    )
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "document_type",
            nullable = false,
            length = 30
    )
    private KnowledgeDocumentType documentType;

    @Column(
            name = "content",
            nullable = false,
            columnDefinition = "TEXT"
    )
    private String content;

    @Column(
            name = "source_url",
            length = 1000
    )
    private String sourceUrl;

    @Column(
            name = "version",
            length = 50
    )
    private String version;

    // =========================
    // STATUS
    // =========================

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private KnowledgeDocumentStatus status =
            KnowledgeDocumentStatus.DRAFT;

    // =========================
    // EFFECTIVE TIME
    // =========================

    @Column(name = "effective_from")
    private OffsetDateTime effectiveFrom;

    @Column(name = "effective_to")
    private OffsetDateTime effectiveTo;
}