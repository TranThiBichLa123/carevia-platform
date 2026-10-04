package com.carevia.service.ai;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceSearchCriteria {

    private String skinType;

    private String skinConcern;

    private BigDecimal minPrice;

    private BigDecimal maxPrice;

    private String brand;
    private String keyword;

    private SortType sort;

    public enum SortType {
        PRICE_ASC,
        PRICE_DESC,
        RATING_DESC,
        POPULAR
    }
}