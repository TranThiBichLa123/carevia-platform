package com.carevia.ai.dto;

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