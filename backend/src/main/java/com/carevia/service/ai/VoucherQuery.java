package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.VoucherIntent;

public record VoucherQuery(
        VoucherIntent intent,
        String voucherCode
) {
}