package com.carevia.ai.service;

import com.carevia.shared.constant.aichatbot.BookingActionIntent;

public record BookingActionQuery(
        BookingActionIntent intent,
        String bookingCode
) {
}