package com.carevia.shared.dto.response.refund;

import com.carevia.shared.constant.OrderStatus;
import com.carevia.shared.constant.PaymentStatus;
import com.carevia.shared.constant.RefundStatus;
import com.carevia.shared.constant.ReturnProgressStep;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundResponse {
    private Long id;
    /** ORDER_CANCEL | BOOKING_CANCEL | ORDER_RETURN */
    private String refundType;
    private Long orderId;
    private String orderCode;
    private OrderStatus orderStatus;
    private PaymentStatus paymentStatus;
    private Long bookingId;
    private String bookingCode;
    private BigDecimal amount;
    private BigDecimal refundedAmount;
    private BigDecimal maxRefundableAmount;
    private String reasonCode;
    private String reasonDetail;
    private RefundStatus status;
    private ReturnProgressStep returnProgress;
    private String reviewInstruction;
    private String internalNote;
    private String policyApplied;
    private String externalRefundId;
    private Instant requestedAt;
    private Instant processedAt;
    private Long accountId;
    private String customerName;
    private String customerEmail;
    private Long brandId;
    private String brandName;
    private String itemSummary;
    private String paymentMethod;
    private String paymentTransactionId;
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountHolder;
    private String processedByAdminName;
    private List<RefundEvidenceResponse> evidences;
    private List<RefundHistoryResponse> histories;
}
