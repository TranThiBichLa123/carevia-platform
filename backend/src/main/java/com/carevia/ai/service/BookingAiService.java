package com.carevia.ai.service;

import com.carevia.user.entity.Account;
import com.carevia.booking.entity.Booking;
import com.carevia.user.repository.AccountRepository;
import com.carevia.booking.repository.BookingRepository;
import com.carevia.shared.constant.aichatbot.BookingIntent;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingAiService {

    private final BookingRepository bookingRepository;
    private final AccountRepository accountRepository;

    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    // =========================
    // MAIN
    // =========================

    @Transactional(readOnly = true)
    public String handle(
            BookingIntent intent,
            String email) {

        Account account = accountRepository
                .findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản."));

        return switch (intent) {

            case LIST_BOOKINGS ->
                listBookings(account.getId());

            case UPCOMING_BOOKING ->
                getUpcomingBooking(account.getId());

            case BOOKING_STATUS ->
                getLatestBookingStatus(account.getId());

            case NONE -> null;
        };
    }

    // =========================
    // LIST
    // =========================

    private String listBookings(Long accountId) {

        List<Booking> bookings = bookingRepository
                .findByAccountIdOrderByCreatedAtDesc(
                        accountId,
                        PageRequest.of(0, 5))
                .getContent();

        if (bookings.isEmpty()) {
            return "Bạn chưa có lịch đặt trải nghiệm nào.";
        }

        StringBuilder result = new StringBuilder(
                "Các lịch đặt gần đây của bạn:\n");

        for (Booking booking : bookings) {

            result.append("\n")
                    .append(formatBooking(booking));
        }

        return result.toString();
    }

    // =========================
    // UPCOMING
    // =========================

    private String getUpcomingBooking(Long accountId) {

        List<Booking> bookings = bookingRepository.findUpcomingBookings(
                accountId,
                LocalDate.now());

        if (bookings.isEmpty()) {
            return "Bạn hiện không có lịch trải nghiệm sắp tới.";
        }

        Booking booking = bookings.get(0);

        return """
                Lịch trải nghiệm sắp tới của bạn:

                %s
                """
                .formatted(
                        formatBooking(booking));
    }

    // =========================
    // STATUS
    // =========================

    private String getLatestBookingStatus(
            Long accountId) {

        List<Booking> bookings = bookingRepository
                .findByAccountIdOrderByCreatedAtDesc(
                        accountId,
                        PageRequest.of(0, 5))
                .getContent();

        if (bookings.isEmpty()) {
            return "Bạn chưa có booking nào để kiểm tra.";
        }

        Booking booking = bookings.get(0);

        return """
                Booking %s hiện đang ở trạng thái: %s.

                %s
                """
                .formatted(
                        booking.getBookingCode(),
                        translateStatus(
                                booking.getStatus().name()),
                        formatBooking(booking));
    }

    // =========================
    // FORMAT
    // =========================

    private String formatBooking(Booking booking) {

        String deviceName = booking.getDevice() != null
                ? booking.getDevice().getName()
                : "Không xác định";

        String branchName = booking.getSession() != null
                ? booking.getSession().getBranchName()
                : "Không xác định";

        return """
                • Mã booking: %s
                • Thiết bị: %s
                • Ngày: %s
                • Thời gian: %s - %s
                • Địa điểm: %s
                • Trạng thái: %s
                """
                .formatted(
                        booking.getBookingCode(),
                        deviceName,
                        booking.getAppointmentDate()
                                .format(DATE_FORMAT),
                        booking.getStartTime(),
                        booking.getEndTime(),
                        branchName,
                        translateStatus(
                                booking.getStatus().name()));
    }

    private String translateStatus(String status) {

        return switch (status) {

            case "PENDING_CONFIRM" ->
                "Chờ xác nhận";

            case "CONFIRMED" ->
                "Đã xác nhận";

            case "CHECKED_IN" ->
                "Đã check-in";

            case "COMPLETED" ->
                "Đã hoàn thành";

            case "CANCELLED" ->
                "Đã hủy";

            case "NO_SHOW" ->
                "Không đến";

            case "EXPIRED" ->
                "Đã hết hạn";

            default -> status;
        };
    }
}