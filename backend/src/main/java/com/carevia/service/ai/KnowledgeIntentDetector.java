package com.carevia.service.ai;

import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class KnowledgeIntentDetector {

    private static final List<String> KNOWLEDGE_KEYWORDS =
            List.of(
                    // Policy
                    "chính sách",
                    "quy định",
                    "điều khoản",

                    // Return / Refund
                    "đổi trả",
                    "trả hàng",
                    "hoàn tiền",
                    "refund",

                    // Warranty
                    "bảo hành",
                    "warranty",

                    // Device guide
                    "hướng dẫn sử dụng",
                    "cách sử dụng",
                    "cách dùng",
                    "sử dụng như thế nào",

                    // Booking / Carevia usage
                    "đặt lịch",
                    "hủy lịch",
                    "trải nghiệm thiết bị",

                    // FAQ
                    "carevia là gì",
                    "carevia có",
                    "carevia hỗ trợ"
            );

    public boolean isKnowledgeQuestion(String message) {

        if (message == null || message.isBlank()) {
            return false;
        }

        String text = message
                .toLowerCase()
                .trim();

        return KNOWLEDGE_KEYWORDS
                .stream()
                .anyMatch(text::contains);
    }
}