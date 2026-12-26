package com.carevia.ai.service;

import com.carevia.ai.dto.RagCitationResponse;
import com.carevia.ai.entity.KnowledgeChunk;
import com.carevia.shared.constant.aichatbot.AiResponseType;
import com.carevia.shared.constant.aichatbot.KnowledgeDocumentType;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class RagService {

    public static final String PROMPT_VERSION = "rag-v2.0";

    private static final String INSUFFICIENT_DATA_REPLY = """
            Carevia hiện chưa tìm thấy đủ thông tin trong tài liệu chính thức để trả lời chính xác câu hỏi này.
            Bạn vui lòng cung cấp thêm chi tiết (ví dụ: tên thiết bị, chủ đề chính sách) hoặc liên hệ nhân viên thương hiệu/CSKH Carevia qua mục Chat hỗ trợ để được tư vấn trực tiếp nhé.
            """.trim();

    private static final Pattern EMAIL_PATTERN = Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}");
    private static final Pattern PHONE_PATTERN = Pattern.compile("(?:\\+84|84|0)(?:\\s|\\.|-)??(?:\\d(?:\\s|\\.|-)??){8,10}");
    private static final Pattern BEARER_PATTERN = Pattern.compile("(?i)Bearer\\s+[A-Za-z0-9._\\-]+");
    private static final Pattern LONG_NUMBER_PATTERN = Pattern.compile("\\b\\d{12,19}\\b");

    private final KnowledgeSearchService knowledgeSearchService;
    private final KnowledgeIntentDetector knowledgeIntentDetector;
    private final GeminiService geminiService;
    private final int topK;
    private final int maxContextChars;
    private final double minScore;
    private final double highConfidenceScore;

    @Autowired
    public RagService(
            KnowledgeSearchService knowledgeSearchService,
            KnowledgeIntentDetector knowledgeIntentDetector,
            GeminiService geminiService,
            @Value("${rag.top-k:5}") int topK,
            @Value("${rag.max-context-chars:4000}") int maxContextChars,
            @Value("${rag.min-score:0.20}") double minScore,
            @Value("${rag.high-confidence-score:0.45}") double highConfidenceScore
    ) {
        this.knowledgeSearchService = knowledgeSearchService;
        this.knowledgeIntentDetector = knowledgeIntentDetector;
        this.geminiService = geminiService;
        this.topK = Math.max(1, topK);
        this.maxContextChars = Math.max(500, maxContextChars);
        this.minScore = minScore;
        this.highConfidenceScore = highConfidenceScore;
    }

    public String answer(String question) {
        RagResult result = answerDetailed(question, null, null);
        return result.grounded() ? result.answer() : null;
    }

    public RagResult answerDetailed(String question, String conversationContext, Long brandId) {
        return executeRag(question, conversationContext, brandId, minScore);
    }

    public Optional<RagResult> tryHighConfidenceAnswer(String question, String conversationContext, Long brandId) {
        RagResult result = executeRag(question, conversationContext, brandId, highConfidenceScore);
        return result.grounded() ? Optional.of(result) : Optional.empty();
    }

    public String sanitizeSensitiveData(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String sanitized = BEARER_PATTERN.matcher(text).replaceAll("Bearer [REDACTED]");
        sanitized = EMAIL_PATTERN.matcher(sanitized).replaceAll("[EMAIL_REDACTED]");
        sanitized = PHONE_PATTERN.matcher(sanitized).replaceAll("[PHONE_REDACTED]");
        sanitized = LONG_NUMBER_PATTERN.matcher(sanitized).replaceAll("[NUMBER_REDACTED]");
        return sanitized;
    }

    private RagResult executeRag(String question, String conversationContext, Long brandId, double threshold) {
        long startNs = System.nanoTime();

        if (question == null || question.isBlank()) {
            return new RagResult(
                    false,
                    INSUFFICIENT_DATA_REPLY,
                    AiResponseType.CLARIFICATION,
                    List.of(),
                    false,
                    null,
                    PROMPT_VERSION,
                    elapsedMs(startNs)
            );
        }

        String safeQuestion = sanitizeSensitiveData(question.trim());
        KnowledgeDocumentType preferredTopic = knowledgeIntentDetector.detectTopic(safeQuestion).orElse(null);

        List<RetrievedChunk> retrieved = knowledgeSearchService.retrieveRelevantChunks(
                safeQuestion,
                preferredTopic,
                brandId,
                topK,
                threshold
        );

        if (retrieved.isEmpty()) {
            return new RagResult(
                    false,
                    INSUFFICIENT_DATA_REPLY,
                    AiResponseType.CLARIFICATION,
                    List.of(),
                    false,
                    null,
                    PROMPT_VERSION,
                    elapsedMs(startNs)
            );
        }

        List<RetrievedChunk> selectedChunks = selectWithinContextBudget(retrieved);
        String context = buildContext(selectedChunks);
        String boundedHistory = boundConversationHistory(sanitizeSensitiveData(conversationContext));

        String prompt = buildGroundedPrompt(context, boundedHistory, safeQuestion);
        String rawAnswer = geminiService.ask(prompt);
        int latencyMs = elapsedMs(startNs);

        boolean isError = rawAnswer == null
                || rawAnswer.isBlank()
                || GeminiService.BUSY_MESSAGE.equals(rawAnswer.trim())
                || rawAnswer.startsWith("Lỗi phân tích")
                || rawAnswer.startsWith("Không nhận được phản hồi")
                || rawAnswer.startsWith("Carevia Assistant hiện không thể");

        AiResponseType responseType = isError ? AiResponseType.ERROR : AiResponseType.ANSWER;
        List<RagCitationResponse> citations = toCitations(selectedChunks);

        return new RagResult(
                true,
                rawAnswer != null && !rawAnswer.isBlank() ? rawAnswer.trim() : GeminiService.BUSY_MESSAGE,
                responseType,
                citations,
                true,
                geminiService.getModel(),
                PROMPT_VERSION,
                latencyMs
        );
    }

    private List<RetrievedChunk> selectWithinContextBudget(List<RetrievedChunk> retrieved) {
        List<RetrievedChunk> selected = new ArrayList<>();
        int usedChars = 0;

        for (RetrievedChunk rc : retrieved) {
            int chunkLen = rc.chunk().getContent() != null ? rc.chunk().getContent().length() : 0;
            if (!selected.isEmpty() && usedChars + chunkLen > maxContextChars) {
                break;
            }
            selected.add(rc);
            usedChars += chunkLen;
        }

        return selected;
    }

    private String buildContext(List<RetrievedChunk> selectedChunks) {
        StringBuilder context = new StringBuilder();
        for (int i = 0; i < selectedChunks.size(); i++) {
            KnowledgeChunk chunk = selectedChunks.get(i).chunk();
            context.append("""
                    [Nguồn #%d]
                    Mã tài liệu: %s
                    Tiêu đề: %s
                    Loại tài liệu: %s
                    Thương hiệu: %s
                    Phiên bản: %s
                    Đoạn: #%d
                    Nội dung:
                    %s

                    """.formatted(
                    i + 1,
                    safe(chunk.getDocumentCode()),
                    safe(chunk.getDocumentTitle()),
                    chunk.getDocumentType() != null ? chunk.getDocumentType().name() : "Không xác định",
                    safe(chunk.getBrandName() != null ? chunk.getBrandName() : "Carevia (toàn sàn)"),
                    safe(chunk.getVersion()),
                    chunk.getChunkIndex() != null ? chunk.getChunkIndex() : 0,
                    safe(chunk.getContent())
            ));
        }
        return context.toString();
    }

    private String buildGroundedPrompt(String context, String conversationHistory, String question) {
        String historyBlock = conversationHistory.isBlank()
                ? "Chưa có lịch sử hội thoại liên quan."
                : conversationHistory;

        return """
                Bạn là trợ lý AI của nền tảng Carevia.
                Hãy trả lời câu hỏi của người dùng CHỈ dựa trên các đoạn tài liệu Carevia được cung cấp bên dưới.

                ========================
                TÀI LIỆU CAREVIA (RAG)
                ========================
                %s
                ========================
                NGỮ CẢNH HỘI THOẠI GẦN ĐÂY
                ========================
                %s

                ========================
                CÂU HỎI HIỆN TẠI
                ========================
                %s

                ========================
                QUY TẮC BẮT BUỘC
                ========================
                - Chỉ sử dụng thông tin có trong các nguồn tài liệu Carevia ở trên.
                - Khi trích dẫn ý chính từ tài liệu, hãy ghi rõ mã tài liệu trong ngoặc vuông, ví dụ: [POL-RETURN-001].
                - Không tự bịa chính sách, quy định, giá, tồn kho, trạng thái đơn hàng, thời hạn hay điều kiện bảo hành.
                - Chatbot không thay thế chuyên gia y tế hoặc bác sĩ da liễu; không chẩn đoán hoặc cam kết điều trị bệnh.
                - Chatbot không tự thực hiện giao dịch (thanh toán, đặt lịch, hủy đơn).
                - Nếu tài liệu chưa đủ để trả lời đầy đủ, hãy nói rõ giới hạn thông tin và gợi ý người dùng cung cấp thêm chi tiết hoặc liên hệ nhân viên Carevia.
                - Trả lời bằng tiếng Việt tự nhiên, rõ ràng, ngắn gọn và dễ hiểu.

                Trả lời:
                """.formatted(context, historyBlock, question);
    }

    private String boundConversationHistory(String history) {
        if (history == null || history.isBlank()) {
            return "";
        }
        int limit = 1000;
        String trimmed = history.trim();
        if (trimmed.length() <= limit) {
            return trimmed;
        }
        return "..." + trimmed.substring(trimmed.length() - limit);
    }

    private List<RagCitationResponse> toCitations(List<RetrievedChunk> chunks) {
        return chunks.stream()
                .map(rc -> {
                    KnowledgeChunk c = rc.chunk();
                    double roundedScore = Math.round(rc.finalScore() * 1000.0) / 1000.0;
                    return new RagCitationResponse(
                            c.getDocumentCode(),
                            c.getDocumentTitle(),
                            c.getDocumentType(),
                            c.getBrandName(),
                            c.getVersion(),
                            c.getSourceUrl(),
                            c.getChunkIndex(),
                            buildExcerpt(c.getContent()),
                            roundedScore
                    );
                })
                .toList();
    }

    private String buildExcerpt(String content) {
        if (content == null || content.isBlank()) {
            return "";
        }
        String singleLine = content.replaceAll("\\s+", " ").trim();
        int maxLen = 220;
        if (singleLine.length() <= maxLen) {
            return singleLine;
        }
        return singleLine.substring(0, maxLen).trim() + "...";
    }

    private String safe(String value) {
        if (value == null || value.isBlank()) {
            return "Không có thông tin";
        }
        return value;
    }

    private int elapsedMs(long startNs) {
        return (int) Math.max(0L, (System.nanoTime() - startNs) / 1_000_000L);
    }
}
