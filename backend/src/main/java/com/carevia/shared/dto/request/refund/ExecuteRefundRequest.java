package com.carevia.shared.dto.request.refund;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExecuteRefundRequest {
    /** Optional partial/full refund amount; defaults to remaining refundable amount */
    private BigDecimal amount;
    private String note;
    /** If true, settles manually without calling ZaloPay /v2/refund */
    private Boolean manualMode;
}
