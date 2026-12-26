package com.carevia.ai.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    public static final String BUSY_MESSAGE = "Carevia Assistant hiện đang bận, vui lòng thử lại sau.";

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GeminiService(
            RestClient.Builder builder,
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.model:gemini-2.5-flash}") String model) {

        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model;

        this.restClient = builder
                .baseUrl("https://generativelanguage.googleapis.com")
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    public String getModel() {
        return model;
    }

    public String ask(String message) {

        if (apiKey.isBlank()) {
            return BUSY_MESSAGE;
        }

        String systemInstruction = """
                Bạn là Carevia AI Chatbot - trợ lý AI của nền tảng thương mại điện tử và đặt lịch trải nghiệm thiết bị chăm sóc da Carevia.

                Nhiệm vụ:
                - Hỗ trợ tra cứu thông tin thiết bị, cách sử dụng theo tài liệu, chính sách mua hàng và hướng dẫn liên hệ nhân viên khi cần.
                - Tư vấn thiết bị chăm sóc da dựa trên dữ liệu được hệ thống cung cấp.
                - Diễn đạt thông tin đơn hàng, booking và voucher khi hệ thống cung cấp dữ liệu tương ứng.

                Quy tắc bắt buộc:
                1. Chatbot không thay thế chuyên gia y tế hoặc tự thực hiện giao dịch.
                2. Không bịa giá, tồn kho, trạng thái đơn hàng hoặc chính sách.
                3. Không tự tạo thông tin về sản phẩm, đơn hàng, booking hoặc voucher ngoài dữ liệu được cung cấp.
                4. Nếu không có đủ dữ liệu cần thiết, hãy nói rõ chưa có đủ thông tin và gợi ý khách hàng cung cấp thêm thông tin hoặc liên hệ nhân viên Carevia.
                5. Trả lời bằng tiếng Việt tự nhiên, rõ ràng, ngắn gọn và dễ hiểu.
                """;

        Map<String, Object> requestBody = Map.of(
                "systemInstruction", Map.of(
                        "parts", List.of(
                                Map.of("text", systemInstruction)
                        )
                ),

                "contents", List.of(
                        Map.of(
                                "role", "user",
                                "parts", List.of(
                                        Map.of("text", message)
                                )
                        )
                )
        );

        try {

            Map<?, ?> response = restClient.post()
                    .uri(uriBuilder -> uriBuilder
                            .path("/v1beta/models/{model}:generateContent")
                            .queryParam("key", apiKey)
                            .build(model))
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);

            return extractText(response);

        } catch (Exception e) {

            System.err.println(
                    "Lỗi kết nối Gemini API: "
                            + e.getClass().getSimpleName()
                            + " - "
                            + e.getMessage()
            );

            return BUSY_MESSAGE;
        }
    }

    private String extractText(Map<?, ?> response) {

        if (response == null) {
            return "Carevia Assistant hiện không thể tạo câu trả lời.";
        }

        try {

            List<?> candidates = (List<?>) response.get("candidates");

            if (candidates == null || candidates.isEmpty()) {
                return "Không nhận được phản hồi từ AI.";
            }

            Map<?, ?> candidate =
                    (Map<?, ?>) candidates.get(0);

            Map<?, ?> content =
                    (Map<?, ?>) candidate.get("content");

            if (content == null) {
                return "Không tìm thấy nội dung phản hồi.";
            }

            List<?> parts =
                    (List<?>) content.get("parts");

            if (parts == null || parts.isEmpty()) {
                return "Nội dung phản hồi bị trống.";
            }

            StringBuilder result = new StringBuilder();

            for (Object partObject : parts) {

                if (partObject instanceof Map<?, ?> part) {

                    Object text = part.get("text");

                    if (text != null) {
                        result.append(text);
                    }
                }
            }

            if (result.isEmpty()) {
                return "Không thể giải mã văn bản phản hồi.";
            }

            return result.toString();

        } catch (Exception e) {

            System.err.println(
                    "Lỗi parse Gemini response: "
                            + e.getMessage()
            );

            return "Lỗi phân tích dữ liệu từ hệ thống trí tuệ nhân tạo.";
        }
    }
}
