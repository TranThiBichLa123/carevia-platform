package com.carevia.ai.service;

import org.springframework.stereotype.Component;

@Component
public class OrderQueryParser {

    public OrderIntent parse(String message) {

        if (message == null || message.isBlank()) {
            return OrderIntent.NONE;
        }

        String text = message.toLowerCase();

        if (!containsOrderKeyword(text)) {
            return OrderIntent.NONE;
        }

        // Chưa thanh toán
        if (text.contains("chưa thanh toán")
                || text.contains("chờ thanh toán")
                || text.contains("đợi thanh toán")) {

            return OrderIntent.PENDING_PAYMENT_ORDER;
        }

        // Đang giao
        if (text.contains("đang giao")
                || text.contains("vận chuyển")
                || text.contains("đang vận chuyển")) {

            return OrderIntent.SHIPPING_ORDER;
        }

        // Đang xử lý
        if (text.contains("đang xử lý")
                || text.contains("xử lý")) {

            return OrderIntent.PROCESSING_ORDER;
        }

        // Đơn hoàn thành
        if (text.contains("hoàn thành")) {

            return OrderIntent.COMPLETED_ORDER;
        }

        // Gần nhất
        if (text.contains("gần nhất")
                || text.contains("mới nhất")) {

            return OrderIntent.LATEST_ORDER;
        }

        // Lịch sử
        if (text.contains("lịch sử")
                || text.contains("danh sách")
                || text.contains("các đơn")) {

            return OrderIntent.ORDER_HISTORY;
        }

        return OrderIntent.ORDER_HISTORY;
    }

    private boolean containsOrderKeyword(String text) {

        return text.contains("đơn")
                || text.contains("order")
                || text.contains("đã mua")
                || text.contains("lịch sử mua");
    }

}