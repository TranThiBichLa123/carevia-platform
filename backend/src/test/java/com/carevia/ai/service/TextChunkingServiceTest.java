package com.carevia.ai.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class TextChunkingServiceTest {

    @Test
    void cleanTextNormalizesWhitespaceAndControlChars() {
        TextChunkingService service = new TextChunkingService(300, 50);

        String raw = "  Dòng   một \r\n\r\n\r\n\r\n Dòng\t\thai\u0007  \r\n   ";
        String cleaned = service.cleanText(raw);

        assertEquals("Dòng một\n\nDòng hai", cleaned);
    }

    @Test
    void chunkTextReturnsEmptyForBlankInput() {
        TextChunkingService service = new TextChunkingService(300, 50);
        assertTrue(service.chunkText("   \n\t  ").isEmpty());
        assertTrue(service.chunkText(null).isEmpty());
    }

    @Test
    void chunkTextSplitsLongMultiParagraphDocumentWithOverlap() {
        TextChunkingService service = new TextChunkingService(160, 30);

        String doc = """
                Đoạn một quy định đổi trả hàng tại Carevia cho đơn COMPLETED trong vòng bảy ngày.

                Đoạn hai yêu cầu khách hàng gửi lý do và hình ảnh minh họa rõ ràng để nhân viên duyệt.

                Đoạn ba mô tả bước đối soát hoàn tiền về tài khoản khách hàng do quản trị viên xác nhận.

                Đoạn bốn lưu ý chatbot AI không thay thế bác sĩ da liễu hay tự thực hiện giao dịch.
                """;

        List<String> chunks = service.chunkText(doc);

        assertTrue(chunks.size() >= 3, "Expected at least 3 chunks, got " + chunks.size());
        for (String chunk : chunks) {
            assertFalse(chunk.isBlank());
            assertTrue(chunk.length() <= 160, "Chunk exceeded max size: " + chunk.length());
        }
        // Verify tail overlap from chunk 0 appears at start of chunk 1
        String[] words0 = chunks.get(0).split("\\s+");
        String lastWord = words0[words0.length - 1];
        assertTrue(chunks.get(1).contains(lastWord),
                "Expected overlap word '" + lastWord + "' in next chunk");
    }

    @Test
    void estimateTokensReturnsPositiveValueForNonEmptyText() {
        TextChunkingService service = new TextChunkingService();
        assertEquals(0, service.estimateTokens(""));
        assertTrue(service.estimateTokens("Chính sách đổi trả hàng tại Carevia") >= 7);
    }
}
