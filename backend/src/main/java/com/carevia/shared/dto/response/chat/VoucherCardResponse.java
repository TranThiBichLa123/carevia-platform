package com.carevia.shared.dto.response.chat;

import com.carevia.shared.constant.VoucherType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

/** Thẻ voucher trong chat */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoucherCardResponse {

    private Long voucherId;
    private String code;
    private String description;
    private VoucherType voucherType;
    private BigDecimal discountValue;
    private BigDecimal minOrderValue;
    private BigDecimal maxDiscount;
    private Instant endDate;

    /** Tên sản phẩm áp dụng; null = voucher toàn sàn */
    private String applicableDeviceName;

    /** Voucher còn dùng được tại thời điểm đọc tin hay không */
    private boolean valid;
}
