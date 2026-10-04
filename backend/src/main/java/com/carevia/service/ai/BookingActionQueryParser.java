package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.BookingActionIntent;

import org.springframework.stereotype.Component;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class BookingActionQueryParser {

    /*
     * Booking code hiện tại của Carevia có dạng:
     *
     * BK-00F839C2
     * BK-E787DB7B
     */
    private static final Pattern BOOKING_CODE_PATTERN =
            Pattern.compile(
                    "\\bBK-[A-Z0-9]+\\b",
                    Pattern.CASE_INSENSITIVE
            );

    public BookingActionQuery parse(
            String message) {

        if (message == null
                || message.isBlank()) {

            return new BookingActionQuery(
                    BookingActionIntent.NONE,
                    null
            );
        }

        String text =
                message.toLowerCase().trim();

        // Hiện tại chỉ xử lý action hủy
        if (!isCancelIntent(text)) {

            return new BookingActionQuery(
                    BookingActionIntent.NONE,
                    null
            );
        }

        String bookingCode =
                extractBookingCode(message);

        return new BookingActionQuery(
                BookingActionIntent.CANCEL_BOOKING,
                bookingCode
        );
    }

    private boolean isCancelIntent(
            String text) {

        return text.contains("hủy booking")
                || text.contains("huỷ booking")
                || text.contains("hủy lịch")
                || text.contains("huỷ lịch")
                || text.contains("hủy đặt lịch")
                || text.contains("huỷ đặt lịch");
    }

    private String extractBookingCode(
            String message) {

        Matcher matcher =
                BOOKING_CODE_PATTERN.matcher(message);

        if (!matcher.find()) {
            return null;
        }

        return matcher.group()
                .toUpperCase();
    }
}