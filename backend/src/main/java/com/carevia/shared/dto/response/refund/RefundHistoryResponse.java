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
public class RefundHistoryResponse {
    private Long id;
    private String action;
    private String fromStatus;
    private String toStatus;
    private String returnProgressStep;
    private String note;
    private String internalNote;
    private String actorName;
    private String actorRole;
    private Instant createdAt;
}
