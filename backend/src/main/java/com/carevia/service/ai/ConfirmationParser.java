package com.carevia.service.ai;

import com.carevia.shared.constant.aichatbot.ConfirmationIntent;
import org.springframework.stereotype.Component;

@Component
public class ConfirmationParser {

    public ConfirmationIntent parse(String message) {

        if (message == null || message.isBlank()) {
            return ConfirmationIntent.NONE;
        }

        String text = message
                .toLowerCase()
                .trim();

        // =========================
        // REJECT
        // =========================

        if (text.equals("không")
                || text.equals("không hủy")
                || text.equals("không huỷ")
                || text.equals("thôi")
                || text.equals("bỏ đi")
                || text.equals("giữ booking")
                || text.equals("giữ lại")) {

            return ConfirmationIntent.REJECT;
        }

        // =========================
        // CONFIRM
        // =========================

        if (text.equals("đồng ý")
                || text.equals("xác nhận")
                || text.equals("ok")
                || text.equals("okay")
                || text.equals("đúng")
                || text.equals("hủy đi")
                || text.equals("huỷ đi")
                || text.equals("đồng ý hủy")
                || text.equals("đồng ý huỷ")) {

            return ConfirmationIntent.CONFIRM;
        }

        return ConfirmationIntent.NONE;
    }
}