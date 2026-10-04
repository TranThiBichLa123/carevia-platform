package com.carevia.service.ai;
import com.carevia.service.GeminiService;
import com.carevia.core.domain.KnowledgeDocument;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RagService {

    private final KnowledgeSearchService knowledgeSearchService;
    private final GeminiService geminiService;

    public String answer(String question) {

        if (question == null || question.isBlank()) {
            return null;
        }

        // 1. Tìm knowledge liên quan trong Carevia
        List<KnowledgeDocument> documents =
                knowledgeSearchService.search(question);

        // 2. Không có knowledge phù hợp
        if (documents.isEmpty()) {
            return null;
        }

        // 3. Chuyển documents thành context
        String context = buildContext(documents);

        // 4. Tạo grounded prompt
        String prompt = """
                Bạn là trợ lý AI của nền tảng Carevia.

                Hãy trả lời câu hỏi của người dùng CHỈ dựa trên
                tài liệu Carevia được cung cấp bên dưới.

                ========================
                TÀI LIỆU CAREVIA
                ========================

                %s

                ========================
                CÂU HỎI
                ========================

                %s

                ========================
                QUY TẮC
                ========================

                - Chỉ sử dụng thông tin có trong tài liệu Carevia.
                - Không tự tạo chính sách, quy định, giá, thời hạn,
                  điều kiện bảo hành hoặc thông tin sản phẩm.
                - Nếu tài liệu không chứa đủ thông tin để trả lời,
                  hãy nói rõ rằng Carevia chưa có đủ thông tin
                  trong tài liệu hiện tại.
                - Nếu có nhiều tài liệu, hãy tổng hợp nhưng không
                  làm thay đổi ý nghĩa của tài liệu.
                - Không đưa ra thông tin trái với tài liệu.
                - Trả lời bằng tiếng Việt tự nhiên, rõ ràng,
                  ngắn gọn và dễ hiểu.

                Trả lời:
                """
                .formatted(
                        context,
                        question
                );

        return geminiService.ask(prompt);
    }

    private String buildContext(
            List<KnowledgeDocument> documents) {

        StringBuilder context =
                new StringBuilder();

        for (KnowledgeDocument document : documents) {

            context.append(
                    """
                    --- TÀI LIỆU ---
                    Mã tài liệu: %s
                    Tiêu đề: %s
                    Loại tài liệu: %s
                    Phiên bản: %s
                    Nội dung:
                    %s

                    """
                            .formatted(
                                    safe(document.getDocumentCode()),
                                    safe(document.getTitle()),
                                    document.getDocumentType() != null
                                            ? document.getDocumentType().name()
                                            : "Không xác định",
                                    safe(document.getVersion()),
                                    safe(document.getContent())
                            )
            );
        }

        return context.toString();
    }

    private String safe(String value) {

        if (value == null || value.isBlank()) {
            return "Không có thông tin";
        }

        return value;
    }
}