package com.carevia.shared.dto.response.chat;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Câu trả lời mẫu của brand */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CannedReplyResponse {

    private Long id;
    private String title;
    private String content;
    private Instant createdAt;
}
