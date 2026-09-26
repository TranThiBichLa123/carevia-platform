package com.carevia.service.ai;

import com.carevia.core.domain.Brand;
import com.carevia.core.repository.BrandRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class DeviceQueryParser {

    private final BrandRepository brandRepository;

    public DeviceQueryParser(BrandRepository brandRepository) {
        this.brandRepository = brandRepository;
    }

    public DeviceSearchCriteria parse(String message) {

        if (message == null || message.isBlank()) {
            return new DeviceSearchCriteria();
        }

        String text = message.toLowerCase();

        DeviceSearchCriteria.DeviceSearchCriteriaBuilder builder =
                DeviceSearchCriteria.builder();

        // =========================
        // SKIN TYPE
        // =========================

        if (text.contains("da dầu")
                || text.contains("da nhờn")) {

            builder.skinType("da dầu");

        } else if (text.contains("da khô")) {

            builder.skinType("da khô");

        } else if (text.contains("da nhạy cảm")) {

            builder.skinType("da nhạy cảm");

        } else if (text.contains("da hỗn hợp")) {

            builder.skinType("da hỗn hợp");

        } else if (text.contains("da thường")) {

            builder.skinType("da thường");
        }

        // =========================
        // SKIN CONCERN
        // =========================

        if (text.contains("lỗ chân lông")) {

            builder.skinConcern("lỗ chân lông");

        } else if (text.contains("mụn")) {

            builder.skinConcern("mụn");

        } else if (text.contains("nếp nhăn")) {

            builder.skinConcern("nếp nhăn");

        } else if (text.contains("lão hóa")
                || text.contains("trẻ hóa")) {

            builder.skinConcern("lão hóa");

        } else if (text.contains("thâm")) {

            builder.skinConcern("thâm");
        }

        // =========================
        // BRAND - ĐỌC ĐỘNG TỪ DB
        // =========================

        String brand = detectBrand(text);

        if (brand != null) {
            builder.brand(brand);
        }

        // =========================
        // PRICE
        // =========================

        BigDecimal maxPrice = extractMaxPrice(text);

        if (maxPrice != null) {
            builder.maxPrice(maxPrice);
        }

        // =========================
        // SORT
        // =========================

        if (text.contains("rẻ nhất")
                || text.contains("giá thấp nhất")) {

            builder.sort(
                    DeviceSearchCriteria.SortType.PRICE_ASC
            );

        } else if (text.contains("đắt nhất")
                || text.contains("giá cao nhất")) {

            builder.sort(
                    DeviceSearchCriteria.SortType.PRICE_DESC
            );

        } else if (text.contains("đánh giá cao nhất")
                || text.contains("rating cao nhất")) {

            builder.sort(
                    DeviceSearchCriteria.SortType.RATING_DESC
            );

        } else if (text.contains("phổ biến nhất")) {

            builder.sort(
                    DeviceSearchCriteria.SortType.POPULAR
            );
        }

        return builder.build();
    }

    // =========================
    // BRAND DETECTION
    // =========================

    private String detectBrand(String text) {

        List<Brand> brands =
                brandRepository.findByIsActiveTrue();

        for (Brand brand : brands) {

            if (brand.getName() == null
                    || brand.getName().isBlank()) {
                continue;
            }

            String brandName =
                    brand.getName().toLowerCase();

            if (text.contains(brandName)) {
                return brand.getName();
            }
        }

        return null;
    }

    // =========================
    // PRICE DETECTION
    // =========================

    private BigDecimal extractMaxPrice(String text) {

        Pattern millionPattern = Pattern.compile(
                "(?:dưới|không quá|tối đa)\\s+(\\d+(?:[.,]\\d+)?)\\s*(?:triệu|tr)"
        );

        Matcher millionMatcher =
                millionPattern.matcher(text);

        if (millionMatcher.find()) {

            String number =
                    millionMatcher.group(1)
                            .replace(",", ".");

            return new BigDecimal(number)
                    .multiply(
                            new BigDecimal("1000000")
                    );
        }

        Pattern thousandPattern = Pattern.compile(
                "(?:dưới|không quá|tối đa)\\s+(\\d+(?:[.,]\\d+)?)\\s*(?:nghìn|ngàn|k)"
        );

        Matcher thousandMatcher =
                thousandPattern.matcher(text);

        if (thousandMatcher.find()) {

            String number =
                    thousandMatcher.group(1)
                            .replace(",", ".");

            return new BigDecimal(number)
                    .multiply(
                            new BigDecimal("1000")
                    );
        }

        return null;
    }
}