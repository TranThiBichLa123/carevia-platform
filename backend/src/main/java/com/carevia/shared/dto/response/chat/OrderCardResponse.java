package com.carevia.shared.dto.response.chat;

import com.carevia.shared.constant.OrderStatus;
import com.carevia.shared.constant.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

/** Thẻ đơn hàng trong chat */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderCardResponse {

    private Long orderId;
    private String orderCode;
    private OrderStatus status;
    private PaymentStatus paymentStatus;
    private BigDecimal totalAmount;
    private Integer totalItems;

    /** Tên sản phẩm đầu tiên, để hiển thị gợi nhớ nội dung đơn */
    private String firstItemName;

    private Instant createdAt;
}
