package com.carevia.shared.dto.response.ai;

import java.math.BigDecimal;

public record ChatDeviceResponse(
        Long id,
        String name,
        String slug,
        String brand,
        BigDecimal price,
        String imageUrl,
        String skinType
) {
}