package com.carevia.ai.service;

import com.carevia.voucher.entity.Voucher;
import com.carevia.voucher.repository.VoucherRepository;
import com.carevia.shared.constant.VoucherType;
import com.carevia.shared.constant.aichatbot.VoucherIntent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class VoucherAiService {

    private final VoucherRepository voucherRepository;

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy")
                    .withZone(ZoneId.systemDefault());

    @Transactional(readOnly = true)
    public String handle(VoucherQuery query) {

        if (query == null
                || query.intent() == VoucherIntent.NONE) {

            return null;
        }

        return switch (query.intent()) {

            case LIST_ACTIVE_VOUCHERS ->
                    listActiveVouchers();

            case VOUCHER_DETAIL ->
                    getVoucherDetail(
                            query.voucherCode()
                    );

            case VOUCHER_VALIDITY ->
                    checkVoucherValidity(
                            query.voucherCode()
                    );

            case NONE -> null;
        };
    }

    // =========================
    // ACTIVE VOUCHERS
    // =========================

    private String listActiveVouchers() {

        List<Voucher> vouchers =
                voucherRepository
                        .findByStatusAndEndDateAfter(
                                com.carevia.shared.constant
                                        .VoucherStatus.ACTIVE,
                                Instant.now()
                        )
                        .stream()
                        .filter(Voucher::isValid)
                        .limit(5)
                        .toList();

        if (vouchers.isEmpty()) {

            return "Hiện tại Carevia không có voucher "
                    + "nào đang khả dụng.";
        }

        StringBuilder result =
                new StringBuilder(
                        "Các voucher đang khả dụng trên Carevia:\n"
                );

        for (Voucher voucher : vouchers) {

            result.append("\n")
                    .append(formatVoucher(voucher));
        }

        return result.toString();
    }

    // =========================
    // DETAIL
    // =========================

    private String getVoucherDetail(
            String voucherCode) {

        Voucher voucher =
                findVoucher(voucherCode);

        if (voucher == null) {

            return "Mình không tìm thấy voucher "
                    + voucherCode
                    + " trên Carevia.";
        }

        return """
                Thông tin voucher:

                %s
                """
                .formatted(
                        formatVoucher(voucher)
                );
    }

    // =========================
    // VALIDITY
    // =========================

    private String checkVoucherValidity(
            String voucherCode) {

        Voucher voucher =
                findVoucher(voucherCode);

        if (voucher == null) {

            return "Mình không tìm thấy voucher "
                    + voucherCode
                    + " trên Carevia.";
        }

        if (voucher.isValid()) {

            return """
                    Voucher %s hiện vẫn còn hiệu lực.

                    %s
                    """
                    .formatted(
                            voucher.getCode(),
                            formatVoucher(voucher)
                    );
        }

        return """
                Voucher %s hiện không còn khả dụng.

                Trạng thái: %s
                Hạn sử dụng: %s
                """
                .formatted(
                        voucher.getCode(),
                        voucher.getStatus(),
                        formatDate(
                                voucher.getEndDate()
                        )
                );
    }

    private Voucher findVoucher(
            String code) {

        if (code == null || code.isBlank()) {
            return null;
        }

        return voucherRepository
                .findByCode(
                        code.toUpperCase()
                )
                .orElse(null);
    }

    // =========================
    // FORMAT
    // =========================

    private String formatVoucher(
            Voucher voucher) {

        String discount =
                formatDiscount(voucher);

        String minOrder =
                voucher.getMinOrderValue() != null
                        ? formatMoney(
                                voucher.getMinOrderValue()
                        )
                        : "Không yêu cầu";

        String maxDiscount =
                voucher.getMaxDiscount() != null
                        ? formatMoney(
                                voucher.getMaxDiscount()
                        )
                        : "Không giới hạn";

        String applicableDevice =
                voucher.getApplicableDevice() != null
                        ? voucher.getApplicableDevice()
                                .getName()
                        : "Không giới hạn thiết bị cụ thể";

        int remaining =
                Math.max(
                        0,
                        voucher.getTotalQuantity()
                                - voucher.getUsedQuantity()
                );

        return """
                • Mã: %s
                • Ưu đãi: %s
                • Mô tả: %s
                • Đơn tối thiểu: %s
                • Giảm tối đa: %s
                • Thiết bị áp dụng: %s
                • Còn lại: %d lượt
                • Hạn sử dụng: %s
                """
                .formatted(
                        voucher.getCode(),
                        discount,
                        safe(voucher.getDescription()),
                        minOrder,
                        maxDiscount,
                        applicableDevice,
                        remaining,
                        formatDate(
                                voucher.getEndDate()
                        )
                );
    }

    private String formatDiscount(
            Voucher voucher) {

        if (voucher.getVoucherType()
                == VoucherType.PERCENTAGE) {

            return voucher.getDiscountValue()
                    .stripTrailingZeros()
                    .toPlainString()
                    + "%";
        }

        return formatMoney(
                voucher.getDiscountValue()
        );
    }

    private String formatMoney(
            BigDecimal amount) {

        if (amount == null) {
            return "Không có thông tin";
        }

        return String.format(
                "%,.0f VNĐ",
                amount
        );
    }

    private String formatDate(
            Instant instant) {

        if (instant == null) {
            return "Không có thông tin";
        }

        return DATE_FORMAT.format(instant);
    }

    private String safe(String value) {

        return value == null
                || value.isBlank()
                ? "Không có mô tả"
                : value;
    }
}