package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.BookingIntent;
import org.springframework.stereotype.Component;

@Component
public class BookingQueryParser {

    public BookingIntent parse(String message) {

        if (message == null || message.isBlank()) {
            return BookingIntent.NONE;
        }

        String text = message
                .toLowerCase()
                .trim();

        // =========================
        // STATUS
        // =========================

        if (containsAny(
                text,
                "trạng thái booking",
                "trạng thái đặt lịch",
                "booking của tôi đang",
                "lịch của tôi đang",
                "booking đã được xác nhận chưa",
                "lịch đã được xác nhận chưa"
        )) {
            return BookingIntent.BOOKING_STATUS;
        }

        // =========================
        // UPCOMING
        // =========================

        if (containsAny(
                text,
                "lịch sắp tới",
                "booking sắp tới",
                "lịch hẹn sắp tới",
                "lịch trải nghiệm sắp tới",
                "buổi trải nghiệm sắp tới",
                "lịch gần nhất"
        )) {
            return BookingIntent.UPCOMING_BOOKING;
        }

        // =========================
        // LIST
        // =========================

        if (containsAny(
                text,
                "booking của tôi",
                "đặt lịch của tôi",
                "lịch đặt của tôi",
                "lịch trải nghiệm của tôi",
                "xem booking",
                "xem lịch đặt"
        )) {
            return BookingIntent.LIST_BOOKINGS;
        }

        return BookingIntent.NONE;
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