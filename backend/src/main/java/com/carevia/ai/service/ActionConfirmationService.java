package com.carevia.ai.service;

import com.carevia.user.entity.Account;
import com.carevia.ai.entity.AiPendingAction;
import com.carevia.booking.entity.Booking;

import com.carevia.user.repository.AccountRepository;
import com.carevia.booking.repository.BookingRepository;

import com.carevia.booking.service.BookingService;

import com.carevia.shared.constant.aichatbot.AiActionType;
import com.carevia.shared.constant.aichatbot.ConfirmationIntent;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ActionConfirmationService {

    private final ConfirmationParser confirmationParser;

    private final PendingActionService pendingActionService;

    private final AccountRepository accountRepository;

    private final BookingRepository bookingRepository;

    private final BookingService bookingService;


    public String handleConfirmation(
            Long conversationId,
            String email,
            String message) {

        // ==========================================
        // 1. User có đang CONFIRM / REJECT không?
        // ==========================================

        ConfirmationIntent confirmationIntent =
                confirmationParser.parse(message);

        if (confirmationIntent == ConfirmationIntent.NONE) {
            return null;
        }


        // ==========================================
        // 2. Lấy account hiện tại
        // ==========================================

        Account account =
                accountRepository.findByEmail(email)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy tài khoản."
                                )
                        );


        // ==========================================
        // 3. Có pending action không?
        // ==========================================

        AiPendingAction action =
                pendingActionService
                        .findPendingAction(
                                conversationId,
                                account.getId()
                        )
                        .orElse(null);

        /*
         * Rất quan trọng:
         *
         * Nếu user chỉ nói "ok" trong hội thoại bình thường
         * nhưng không có pending action thì method trả null.
         *
         * Sau đó chatbot tiếp tục xử lý như bình thường.
         */
        if (action == null) {
            return null;
        }


        // ==========================================
        // 4. User KHÔNG đồng ý
        // ==========================================

        if (confirmationIntent
                == ConfirmationIntent.REJECT) {

            pendingActionService
                    .markCancelled(action);

            return """
                    Đã hủy yêu cầu thao tác.
                    Booking của bạn được giữ nguyên.
                    """;
        }


        // ==========================================
        // 5. User ĐỒNG Ý
        // ==========================================

        if (confirmationIntent
                == ConfirmationIntent.CONFIRM) {

            return executeAction(
                    action,
                    account
            );
        }

        return null;
    }


    private String executeAction(
            AiPendingAction action,
            Account account) {

        if (action.getActionType()
                == AiActionType.CANCEL_BOOKING) {

            return executeCancelBooking(
                    action,
                    account
            );
        }

        return "Thao tác này hiện chưa được hỗ trợ.";
    }


    private String executeCancelBooking(
            AiPendingAction action,
            Account account) {

        Long bookingId =
                action.getTargetId();

        Booking booking =
                bookingRepository
                        .findById(bookingId)
                        .orElse(null);

        if (booking == null) {

            pendingActionService
                    .markCancelled(action);

            return "Booking không còn tồn tại.";
        }


        /*
         * Không tin hoàn toàn dữ liệu pending action.
         * Kiểm tra ownership lại lần nữa.
         */
        if (booking.getAccount() == null
                || !booking.getAccount()
                        .getId()
                        .equals(account.getId())) {

            pendingActionService
                    .markCancelled(action);

            return "Bạn không có quyền hủy booking này.";
        }


        try {

            // ======================================
            // GỌI BUSINESS SERVICE THẬT
            // ======================================

            bookingService.cancelBooking(
                    bookingId,
                    account.getId(),
                    "Hủy booking qua Carevia AI Assistant"
            );


            // Chỉ EXECUTED sau khi business action thành công
            pendingActionService
                    .markExecuted(action);


            return "Booking "
                    + booking.getBookingCode()
                    + " đã được hủy thành công.";

        } catch (Exception e) {

            /*
             * Không mark EXECUTED nếu BookingService lỗi.
             */

            System.err.println(
                    "AI ACTION - Cancel booking failed: "
                            + e.getMessage()
            );

            return "Không thể hủy booking "
                    + booking.getBookingCode()
                    + " lúc này. Vui lòng kiểm tra lại trạng thái booking.";
        }
    }
}