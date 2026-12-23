package com.carevia.shared.dto.request.refund;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReviewRefundRequest {
    /** APPROVE | REJECT | REQUEST_MORE_INFO */
    private String decision;
    private String reason;
    private String instruction;
    private String internalNote;
    private String policyApplied;
}
