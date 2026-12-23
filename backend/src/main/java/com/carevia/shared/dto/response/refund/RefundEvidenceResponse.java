package com.carevia.shared.dto.response.refund;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundEvidenceResponse {
    private Long id;
    private String url;
    private String fileName;
    private String contentType;
    private Long fileSize;
    private Boolean isDraft;
    private Instant createdAt;
}
