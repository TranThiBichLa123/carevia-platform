package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.BookingActionIntent;

public record BookingActionQuery(
        BookingActionIntent intent,
        String bookingCode
) {
}