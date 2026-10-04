package com.carevia.core.repository;

import com.carevia.core.domain.KnowledgeDocument;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface KnowledgeDocumentRepository
        extends JpaRepository<KnowledgeDocument, Long>,
                JpaSpecificationExecutor<KnowledgeDocument> {

    List<KnowledgeDocument> findByStatus(
            KnowledgeDocumentStatus status
    );
}