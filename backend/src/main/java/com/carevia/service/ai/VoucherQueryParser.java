package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.VoucherIntent;
import org.springframework.stereotype.Component;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class VoucherQueryParser {

    private static final Pattern VOUCHER_CODE_PATTERN =
            Pattern.compile(
                    "\\b[A-Z][A-Z0-9_-]{2,49}\\b"
            );

    public VoucherQuery parse(String message) {

        if (message == null || message.isBlank()) {
            return new VoucherQuery(
                    VoucherIntent.NONE,
                    null
            );
        }

        String text = message.trim();

        String lowerText =
                text.toLowerCase();

        String voucherCode =
                extractVoucherCode(text);

        // =========================
        // VOUCHER VALIDITY
        // =========================

        if (voucherCode != null
                && containsAny(
                        lowerText,
                        "còn hạn",
                        "hết hạn",
                        "còn dùng",
                        "dùng được",
                        "còn hiệu lực",
                        "hợp lệ"
                )) {

            return new VoucherQuery(
                    VoucherIntent.VOUCHER_VALIDITY,
                    voucherCode
            );
        }

        // =========================
        // VOUCHER DETAIL
        // =========================

        if (voucherCode != null
                && containsAny(
                        lowerText,
                        "voucher",
                        "mã giảm giá",
                        "giảm bao nhiêu",
                        "giảm được bao nhiêu",
                        "thông tin"
                )) {

            return new VoucherQuery(
                    VoucherIntent.VOUCHER_DETAIL,
                    voucherCode
            );
        }

        // =========================
        // ACTIVE VOUCHERS
        // =========================

        if (containsAny(
                lowerText,
                "voucher nào",
                "mã giảm giá nào",
                "voucher đang có",
                "voucher hiện có",
                "voucher đang dùng được",
                "voucher còn dùng được",
                "voucher còn hiệu lực"
        )) {

            return new VoucherQuery(
                    VoucherIntent.LIST_ACTIVE_VOUCHERS,
                    null
            );
        }

        return new VoucherQuery(
                VoucherIntent.NONE,
                null
        );
    }

    private String extractVoucherCode(
            String text) {

        Matcher matcher =
                VOUCHER_CODE_PATTERN.matcher(text);

        while (matcher.find()) {

            String candidate =
                    matcher.group();

            // tránh coi từ thông thường viết hoa là voucher
            if (!candidate.equalsIgnoreCase("VOUCHER")
                    && !candidate.equalsIgnoreCase("CAREVIA")) {

                return candidate.toUpperCase();
            }
        }

        return null;
    }

    private boolean containsAny(
            String text,
            String... keywords) {

        for (String keyword : keywords) {

            if (text.contains(keyword)) {
                return true;
            }
        }

        return false;
    }
}