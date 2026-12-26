package com.carevia.ai.service;

import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.ai.entity.KnowledgeDocument;
import com.carevia.shared.constant.aichatbot.AiResponseType;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RagServiceTest {

    @Mock
    private KnowledgeSearchService knowledgeSearchService;

    @Mock
    private GeminiService geminiService;

    private KnowledgeIntentDetector intentDetector;
    private RagService ragService;

    @BeforeEach
    void setUp() {
        intentDetector = new KnowledgeIntentDetector();
        ragService = new RagService(
                knowledgeSearchService,
                intentDetector,
                geminiService,
                5,
                4000,
                0.20,
                0.45
        );
    }

    @Test
    void returnsGroundedAnswerWithCitationsAndRedactsPii() {
        KnowledgeChunk chunk = KnowledgeChunk.builder()
                .id(1L)
                .document(KnowledgeDocument.builder().id(10L).build())
                .chunkIndex(0)
                .documentCode("POL-RETURN-001")
                .documentTitle("Chính sách đổi trả và hoàn tiền")
                .documentType(KnowledgeDocumentType.POLICY)
                .version("v1.0")
                .sourceUrl("https://carevia.vn/policies/return-refund")
                .content("Đơn hàng COMPLETED được phép trả hàng trong vòng 7 ngày kể từ updatedAt.")
                .build();

        when(knowledgeSearchService.retrieveRelevantChunks(anyString(), eq(KnowledgeDocumentType.POLICY), isNull(), eq(5), eq(0.20)))
                .thenReturn(List.of(new RetrievedChunk(chunk, 0.85, 0.72, 0.80)));
        when(geminiService.getModel()).thenReturn("gemini-2.5-flash");
        when(geminiService.ask(anyString())).thenReturn("Bạn có thể trả hàng trong vòng 7 ngày đối với đơn COMPLETED [POL-RETURN-001].");

        RagResult result = ragService.answerDetailed(
                "Chính sách trả hàng thế nào? Email tôi là test@example.com, sđt 0901234567",
                "USER: Xin chào",
                null
        );

        assertTrue(result.grounded());
        assertTrue(result.usedGemini());
        assertEquals(AiResponseType.ANSWER, result.responseType());
        assertEquals("gemini-2.5-flash", result.modelName());
        assertEquals(RagService.PROMPT_VERSION, result.promptVersion());
        assertEquals(1, result.citations().size());
        assertEquals("POL-RETURN-001", result.citations().get(0).documentCode());

        ArgumentCaptor<String> promptCaptor = ArgumentCaptor.forClass(String.class);
        verify(geminiService).ask(promptCaptor.capture());
        String sentPrompt = promptCaptor.getValue();
        assertFalse(sentPrompt.contains("test@example.com"));
        assertFalse(sentPrompt.contains("0901234567"));
        assertTrue(sentPrompt.contains("[EMAIL_REDACTED]"));
        assertTrue(sentPrompt.contains("[PHONE_REDACTED]"));
        assertTrue(sentPrompt.contains("POL-RETURN-001"));
    }

    @Test
    void returnsClarificationWithoutCallingGeminiWhenNoDocumentsFound() {
        when(knowledgeSearchService.retrieveRelevantChunks(anyString(), any(), isNull(), eq(5), eq(0.20)))
                .thenReturn(List.of());

        RagResult result = ragService.answerDetailed("Chính sách vận chuyển quốc tế ra sao?", null, null);

        assertFalse(result.grounded());
        assertFalse(result.usedGemini());
        assertEquals(AiResponseType.CLARIFICATION, result.responseType());
        assertTrue(result.citations().isEmpty());
        assertTrue(result.answer().contains("chưa tìm thấy đủ thông tin"));
        verify(geminiService, never()).ask(anyString());
    }

    @Test
    void intentDetectorHandlesAccentedAndUnaccentedVietnamese() {
        assertEquals(Optional.of(KnowledgeDocumentType.POLICY), intentDetector.detectTopic("Chính sách đổi trả hoàn tiền"));
        assertEquals(Optional.of(KnowledgeDocumentType.POLICY), intentDetector.detectTopic("chinh sach bao hanh"));
        assertEquals(Optional.of(KnowledgeDocumentType.DEVICE_GUIDE), intentDetector.detectTopic("huong dan su dung may rua mat"));
        assertEquals(Optional.of(KnowledgeDocumentType.FAQ), intentDetector.detectTopic("Carevia là gì?"));
        assertFalse(intentDetector.isKnowledgeQuestion("xin chào bạn"));
    }
}
