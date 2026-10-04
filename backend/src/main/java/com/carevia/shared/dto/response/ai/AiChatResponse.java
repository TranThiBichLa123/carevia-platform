package com.carevia.shared.dto.response.ai;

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

    /**
     * Response dạng text thông thường.
     */
    public static AiChatResponse text(
            Long conversationId,
            String reply
    ) {
        return new AiChatResponse(
                conversationId,
                "TEXT",
                reply,
                null
        );
    }

    /**
     * Response có danh sách thiết bị.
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
                devices
        );
    }
}