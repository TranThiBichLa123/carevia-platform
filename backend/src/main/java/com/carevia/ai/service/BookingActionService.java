package com.carevia.ai.service;

import com.carevia.user.entity.Account;
import com.carevia.ai.entity.AiConversation;
import com.carevia.booking.entity.Booking;
import com.carevia.user.repository.AccountRepository;
import com.carevia.booking.repository.BookingRepository;
import com.carevia.shared.constant.BookingStatus;
import com.carevia.shared.constant.aichatbot.BookingActionIntent;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class BookingActionService {

    private final BookingRepository bookingRepository;
    private final AccountRepository accountRepository;
    private final PendingActionService pendingActionService;

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Transactional
    public String prepareAction(
            BookingActionQuery query,
            AiConversation conversation,
            String email) {

        if (query == null
                || query.intent() == BookingActionIntent.NONE) {
            return null;
        }

        if (query.intent() == BookingActionIntent.CANCEL_BOOKING) {
            return prepareCancelBooking(
                    query,
                    conversation,
                    email
            );
        }

        return null;
    }

    private String prepareCancelBooking(
            BookingActionQuery query,
            AiConversation conversation,
            String email) {

        if (query.bookingCode() == null
                || query.bookingCode().isBlank()) {

            return """
                    Bạn muốn hủy booking nào?
                    Vui lòng cung cấp mã booking, ví dụ: BK-00F839C2.
                    """;
        }

        Account account =
                accountRepository.findByEmail(email)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy tài khoản."
                                )
                        );

        Booking booking =
                bookingRepository
                        .findByBookingCode(
                                query.bookingCode()
                        )
                        .orElse(null);

        if (booking == null) {
            return "Mình không tìm thấy booking "
                    + query.bookingCode()
                    + ".";
        }

        // QUAN TRỌNG:
        // Không cho user tạo action trên booking của account khác.
        if (booking.getAccount() == null
                || !booking.getAccount()
                        .getId()
                        .equals(account.getId())) {

            return "Mình không tìm thấy booking "
                    + query.bookingCode()
                    + " trong tài khoản của bạn.";
        }

        // Các trạng thái đã kết thúc thì không tạo pending action.
        if (!canCancel(booking)) {
            return "Booking "
                    + booking.getBookingCode()
                    + " hiện ở trạng thái "
                    + translateStatus(
                            booking.getStatus()
                    )
                    + " nên không thể hủy.";
        }

        pendingActionService
                .createCancelBookingAction(
                        conversation,
                        account,
                        booking.getId()
                );

        return buildConfirmationMessage(booking);
    }

    private boolean canCancel(
            Booking booking) {

        if (booking.getStatus() == null) {
            return false;
        }

        return booking.getStatus()
                == BookingStatus.PENDING_CONFIRM
                || booking.getStatus()
                == BookingStatus.CONFIRMED;
    }

    private String buildConfirmationMessage(
            Booking booking) {

        String deviceName =
                booking.getDevice() != null
                        ? booking.getDevice().getName()
                        : "Không xác định";

        String date =
                booking.getAppointmentDate() != null
                        ? booking.getAppointmentDate()
                                .format(DATE_FORMAT)
                        : "Không xác định";

        return """
                Bạn đang yêu cầu hủy booking:

                • Mã booking: %s
                • Thiết bị: %s
                • Ngày: %s
                • Thời gian: %s - %s
                • Trạng thái: %s

                Bạn có chắc chắn muốn hủy booking này không?
                Hãy trả lời "Đồng ý" để xác nhận hoặc "Không" để giữ booking.
                """
                .formatted(
                        booking.getBookingCode(),
                        deviceName,
                        date,
                        booking.getStartTime(),
                        booking.getEndTime(),
                        translateStatus(
                                booking.getStatus()
                        )
                );
    }

    private String translateStatus(
            BookingStatus status) {

        if (status == null) {
            return "Không xác định";
        }

        return switch (status) {
            case PENDING_CONFIRM -> "Chờ xác nhận";
            case CONFIRMED -> "Đã xác nhận";
            case CHECKED_IN -> "Đã check-in";
            case COMPLETED -> "Đã hoàn thành";
            case CANCELLED -> "Đã hủy";
            case NO_SHOW -> "Không đến";
            case EXPIRED -> "Đã hết hạn";
        };
    }
}