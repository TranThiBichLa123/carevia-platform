package com.carevia.shared.dto.response.chat;

import com.carevia.shared.constant.DeviceStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Thẻ sản phẩm trong chat. Giá và tồn kho là giá trị tại thời điểm đọc tin
 * (đọc trực tiếp từ Device), FE cần kiểm tra lại khi thêm vào giỏ/thanh toán.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductCardResponse {

    private Long deviceId;
    private String name;
    private String slug;
    private String image;
    private BigDecimal price;
    private BigDecimal originalPrice;
    private Double discountPercentage;
    private Integer stock;
    private DeviceStatus status;

    /** true khi sản phẩm còn bán (AVAILABLE và stock > 0) */
    private boolean available;
}
