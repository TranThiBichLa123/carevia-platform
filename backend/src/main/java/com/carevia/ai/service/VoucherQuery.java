package com.carevia.ai.service;

import com.carevia.shared.constant.aichatbot.VoucherIntent;

public record VoucherQuery(
        VoucherIntent intent,
        String voucherCode
) {
}