package com.carevia.refund.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateRefundBankInfoRequest {
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountHolder;
}
