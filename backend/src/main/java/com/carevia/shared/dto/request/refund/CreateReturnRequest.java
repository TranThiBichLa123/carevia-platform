package com.carevia.shared.dto.request.refund;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateReturnRequest {
    private String reason;
    private List<Long> evidenceIds;
    private BigDecimal requestedAmount;
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountHolder;
}
