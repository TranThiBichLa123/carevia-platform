package com.carevia.ai.service;

import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.ai.entity.KnowledgeDocument;
import com.carevia.ai.repository.KnowledgeChunkRepository;
import com.carevia.ai.repository.KnowledgeDocumentRepository;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentStatus;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class KnowledgeSearchServiceTest {

    @Mock
    private KnowledgeDocumentRepository knowledgeDocumentRepository;

    @Mock
    private KnowledgeChunkRepository knowledgeChunkRepository;

    @Mock
    private GeminiEmbeddingService geminiEmbeddingService;

    private KnowledgeSearchService searchService;

    @BeforeEach
    void setUp() {
        searchService = new KnowledgeSearchService(
                knowledgeDocumentRepository,
                knowledgeChunkRepository,
                new TextChunkingService(600, 100),
                geminiEmbeddingService,
                5,
                0.65,
                0.20
        );
    }

    @Test
    void ranksMatchingChunkHigherUsingKeywordFallbackWhenEmbeddingUnavailable() {
        KnowledgeChunk returnChunk = KnowledgeChunk.builder()
                .id(1L)
                .document(KnowledgeDocument.builder().id(10L).build())
                .chunkIndex(0)
                .documentCode("POL-RETURN-001")
                .documentTitle("Chính sách đổi trả và hoàn tiền")
                .documentType(KnowledgeDocumentType.POLICY)
                .content("Đơn hàng COMPLETED được phép yêu cầu trả hàng hoàn tiền trong vòng 7 ngày.")
                .build();

        KnowledgeChunk guideChunk = KnowledgeChunk.builder()
                .id(2L)
                .document(KnowledgeDocument.builder().id(20L).build())
                .chunkIndex(0)
                .documentCode("GUIDE-DEVICE-001")
                .documentTitle("Hướng dẫn vệ sinh thiết bị")
                .documentType(KnowledgeDocumentType.DEVICE_GUIDE)
                .content("Lau sạch đầu máy bằng khăn mềm sau khi dùng và để khô tự nhiên.")
                .build();

        when(knowledgeChunkRepository.findPublishedEffectiveChunks(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of(guideChunk, returnChunk));
        when(knowledgeDocumentRepository.findPublishedEffectiveDocuments(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of());
        when(geminiEmbeddingService.embedQuery(any())).thenReturn(List.of());

        List<RetrievedChunk> results = searchService.retrieveRelevantChunks(
                "chinh sach doi tra hoan tien",
                KnowledgeDocumentType.POLICY,
                null,
                5,
                0.20
        );

        assertEquals(1, results.size());
        assertEquals("POL-RETURN-001", results.get(0).chunk().getDocumentCode());
        assertEquals(-1.0, results.get(0).semanticScore());
        assertTrue(results.get(0).finalScore() > 0.5);
    }

    @Test
    void usesHybridSemanticAndKeywordScoringWhenEmbeddingsPresent() {
        KnowledgeChunk semanticallyClose = KnowledgeChunk.builder()
                .id(1L)
                .document(KnowledgeDocument.builder().id(10L).build())
                .chunkIndex(0)
                .documentCode("POL-PAY-001")
                .documentTitle("Thanh toán ZaloPay")
                .documentType(KnowledgeDocumentType.POLICY)
                .content("Giao dịch hết hạn tự động sau 24 giờ chờ thanh toán.")
                .embedding(List.of(0.9, 0.1, 0.0))
                .build();

        KnowledgeChunk semanticallyFar = KnowledgeChunk.builder()
                .id(2L)
                .document(KnowledgeDocument.builder().id(20L).build())
                .chunkIndex(0)
                .documentCode("GUIDE-DEVICE-002")
                .documentTitle("Bảo quản pin")
                .documentType(KnowledgeDocumentType.DEVICE_GUIDE)
                .content("Sạc đầy pin trước khi cất thiết bị trong hộp.")
                .embedding(List.of(0.0, 0.0, 1.0))
                .build();

        when(knowledgeChunkRepository.findPublishedEffectiveChunks(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of(semanticallyFar, semanticallyClose));
        when(knowledgeDocumentRepository.findPublishedEffectiveDocuments(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of());
        when(geminiEmbeddingService.embedQuery(any())).thenReturn(List.of(1.0, 0.0, 0.0));

        List<RetrievedChunk> results = searchService.retrieveRelevantChunks(
                "qua han thanh toan",
                KnowledgeDocumentType.POLICY,
                null,
                5,
                0.20
        );

        assertEquals(1, results.size());
        assertEquals("POL-PAY-001", results.get(0).chunk().getDocumentCode());
        assertTrue(results.get(0).semanticScore() > 0.9);
    }

    @Test
    void buildsEphemeralChunksForPublishedDocumentsWithoutPersistedChunks() {
        KnowledgeDocument unchunkedDoc = KnowledgeDocument.builder()
                .id(99L)
                .documentCode("FAQ-CAREVIA-001")
                .title("Câu hỏi thường gặp về Carevia")
                .documentType(KnowledgeDocumentType.FAQ)
                .status(KnowledgeDocumentStatus.PUBLISHED)
                .version("v1.0")
                .content("Carevia là nền tảng thương mại điện tử thiết bị chăm sóc da đa thương hiệu có tính năng đặt lịch trải nghiệm.")
                .build();

        when(knowledgeChunkRepository.findPublishedEffectiveChunks(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of());
        when(knowledgeDocumentRepository.findPublishedEffectiveDocuments(eq(KnowledgeDocumentStatus.PUBLISHED), any(), any()))
                .thenReturn(List.of(unchunkedDoc));
        when(geminiEmbeddingService.embedQuery(any())).thenReturn(List.of());

        List<KnowledgeDocument> docs = searchService.search("Carevia đặt lịch trải nghiệm");

        assertEquals(1, docs.size());
        assertEquals("FAQ-CAREVIA-001", docs.get(0).getDocumentCode());
    }
}
