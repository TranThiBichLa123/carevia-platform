package com.carevia.ai.dto;

import com.carevia.shared.constant.aichatbot.AiIntentGroup;
import com.carevia.shared.constant.aichatbot.AiResponseType;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class AiChatResponse {

    // ID cuộc hội thoại hiện tại
    private Long conversationId;

    // TEXT | DEVICE_LIST
    private String type;

    // Nội dung chatbot trả lời
    private String reply;

    // Danh sách thiết bị nếu type = DEVICE_LIST
    private List<ChatDeviceResponse> devices;

    // Nhóm ý định theo phân luồng Carevia (SIMPLE | BUSINESS | AI_REQUIRED)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private AiIntentGroup intentGroup;

    // Có gọi Gemini API để sinh phản hồi hay không
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Boolean usedGemini;

    // Loại phản hồi (ANSWER | CLARIFICATION | REFUSAL | ERROR)
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private AiResponseType responseType;

    // Nguồn tài liệu trích dẫn khi trả lời bằng RAG
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private List<RagCitationResponse> citations;

    /**
     * Response dạng text thông thường (giữ tương thích ngược).
     */
    public static AiChatResponse text(
            Long conversationId,
            String reply
    ) {
        return new AiChatResponse(
                conversationId,
                "TEXT",
                reply,
                null,
                null,
                null,
                null,
                null
        );
    }

    /**
     * Response dạng text kèm thông tin phân luồng và telemetry.
     */
    public static AiChatResponse text(
            Long conversationId,
            String reply,
            AiIntentGroup intentGroup,
            boolean usedGemini,
            AiResponseType responseType
    ) {
        return new AiChatResponse(
                conversationId,
                "TEXT",
                reply,
                null,
                intentGroup,
                usedGemini,
                responseType,
                null
        );
    }

    /**
     * Response có danh sách thiết bị (giữ tương thích ngược).
     */
    public static AiChatResponse deviceList(
            Long conversationId,
            String reply,
            List<ChatDeviceResponse> devices
    ) {
        return new AiChatResponse(
                conversationId,
                "DEVICE_LIST",
                reply,
                devices,
                AiIntentGroup.BUSINESS,
                false,
                AiResponseType.ANSWER,
                null
        );
    }

    /**
     * Response có danh sách thiết bị kèm thông tin phân luồng.
     */
    public static AiChatResponse deviceList(
            Long conversationId,
            String reply,
            List<ChatDeviceResponse> devices,
            AiIntentGroup intentGroup,
            boolean usedGemini
    ) {
        return new AiChatResponse(
                conversationId,
                "DEVICE_LIST",
                reply,
                devices,
                intentGroup,
                usedGemini,
                AiResponseType.ANSWER,
                null
        );
    }

    /**
     * Response trả lời từ pipeline RAG kèm trích dẫn nguồn.
     */
    public static AiChatResponse rag(
            Long conversationId,
            String reply,
            AiResponseType responseType,
            boolean usedGemini,
            List<RagCitationResponse> citations
    ) {
        return new AiChatResponse(
                conversationId,
                "TEXT",
                reply,
                null,
                AiIntentGroup.AI_REQUIRED,
                usedGemini,
                responseType,
                citations != null && !citations.isEmpty() ? citations : null
        );
    }
}
