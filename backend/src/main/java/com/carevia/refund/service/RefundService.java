package com.carevia.refund.service;

import com.carevia.shared.service.CloudinaryStorageService;
import com.carevia.shared.constant.*;
import com.carevia.refund.dto.ExecuteRefundRequest;
import com.carevia.refund.dto.ReviewRefundRequest;
import com.carevia.refund.dto.UpdateRefundBankInfoRequest;
import com.carevia.refund.dto.UpdateReturnProgressRequest;
import com.carevia.refund.dto.RefundEvidenceResponse;
import com.carevia.refund.dto.RefundHistoryResponse;
import com.carevia.refund.dto.RefundResponse;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.shared.exception.UnauthorizedException;
import com.carevia.shared.util.SecurityUtils;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import com.carevia.booking.entity.Booking;
import com.carevia.booking.repository.BookingRepository;
import com.carevia.device.entity.Brand;
import com.carevia.device.entity.Device;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.notification.service.NotificationService;
import com.carevia.order.entity.Order;
import com.carevia.order.entity.OrderItem;
import com.carevia.order.repository.OrderRepository;
import com.carevia.payment.entity.PaymentTransaction;
import com.carevia.payment.repository.PaymentTransactionRepository;
import com.carevia.payment.service.PayPalService;
import com.carevia.payment.service.ZaloPayService;
import com.carevia.refund.entity.Refund;
import com.carevia.refund.entity.RefundEvidence;
import com.carevia.refund.entity.RefundHistory;
import com.carevia.refund.repository.RefundEvidenceRepository;
import com.carevia.refund.repository.RefundHistoryRepository;
import com.carevia.refund.repository.RefundRepository;
import com.carevia.user.entity.Account;
import com.carevia.user.entity.Client;
import com.carevia.user.entity.Staff;
import com.carevia.user.repository.AccountRepository;
import com.carevia.user.repository.ClientRepository;
import com.carevia.user.repository.StaffRepository;
import com.carevia.user.service.StaffBrandAccessService;

@Service
public class RefundService {

    private static final Logger log = LoggerFactory.getLogger(RefundService.class);
    private static final long RETURN_WINDOW_DAYS = 7;
    private static final int MIN_RETURN_IMAGES = 3;
    private static final int MAX_RETURN_IMAGES = 5;
    private static final int MIN_RETURN_VIDEOS = 1;
    private static final int MAX_RETURN_VIDEOS = 1;
    private static final int MAX_EVIDENCE_FILES = MAX_RETURN_IMAGES + MAX_RETURN_VIDEOS;

    private final RefundRepository refundRepository;
    private final RefundEvidenceRepository refundEvidenceRepository;
    private final RefundHistoryRepository refundHistoryRepository;
    private final OrderRepository orderRepository;
    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final DeviceRepository deviceRepository;
    private final ClientRepository clientRepository;
    private final AccountRepository accountRepository;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final StaffBrandAccessService staffBrandAccessService;
    private final CloudinaryStorageService cloudinaryStorageService;
    private final ZaloPayService zaloPayService;
    private final PayPalService payPalService;
    private final ObjectMapper objectMapper;

    public RefundService(RefundRepository refundRepository,
                         RefundEvidenceRepository refundEvidenceRepository,
                         RefundHistoryRepository refundHistoryRepository,
                         OrderRepository orderRepository,
                         BookingRepository bookingRepository,
                         PaymentTransactionRepository paymentTransactionRepository,
                         DeviceRepository deviceRepository,
                         ClientRepository clientRepository,
                         AccountRepository accountRepository,
                         StaffRepository staffRepository,
                         NotificationService notificationService,
                         StaffBrandAccessService staffBrandAccessService,
                         CloudinaryStorageService cloudinaryStorageService,
                         @Lazy ZaloPayService zaloPayService,
                         @Lazy PayPalService payPalService,
                         ObjectMapper objectMapper) {
        this.refundRepository = refundRepository;
        this.refundEvidenceRepository = refundEvidenceRepository;
        this.refundHistoryRepository = refundHistoryRepository;
        this.orderRepository = orderRepository;
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.deviceRepository = deviceRepository;
        this.clientRepository = clientRepository;
        this.accountRepository = accountRepository;
        this.staffRepository = staffRepository;
        this.notificationService = notificationService;
        this.staffBrandAccessService = staffBrandAccessService;
        this.cloudinaryStorageService = cloudinaryStorageService;
        this.zaloPayService = zaloPayService;
        this.payPalService = payPalService;
        this.objectMapper = objectMapper;
    }

    // =========================================================================
    // UC06: EVIDENCE UPLOAD, DELETE, AND ORPHAN DRAFT CLEANUP
    // =========================================================================

    @Transactional
    public RefundEvidenceResponse uploadEvidence(MultipartFile file, Long refundId, Long accountId) {
        Account uploader = accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        String normalizedType = CloudinaryStorageService.normalizeEvidenceContentType(
                file.getContentType(), file.getOriginalFilename());
        boolean isVideoUpload = CloudinaryStorageService.isVideoContentType(normalizedType, file.getOriginalFilename());

        Refund refund = null;
        if (refundId != null) {
            refund = refundRepository.findById(refundId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hoàn tiền"));
            Account owner = getRefundOwner(refund);
            if (owner == null || !owner.getId().equals(accountId)) {
                throw new UnauthorizedException("Bạn không có quyền đính kèm minh chứng cho yêu cầu này");
            }
            if (refund.getStatus() != RefundStatus.REQUESTED) {
                throw new InvalidRequestException("Chỉ có thể bổ sung minh chứng khi yêu cầu đang ở trạng thái Chờ duyệt hoặc Cần bổ sung");
            }
            List<RefundEvidence> existing = refundEvidenceRepository.findByRefundIdOrderByCreatedAtAsc(refundId);
            long existingVideos = existing.stream().filter(this::isVideoEvidence).count();
            long existingImages = existing.size() - existingVideos;
            if (isVideoUpload && existingVideos >= MAX_RETURN_VIDEOS) {
                throw new InvalidRequestException("Mỗi yêu cầu chỉ được đính kèm tối đa " + MAX_RETURN_VIDEOS + " video minh chứng");
            }
            if (!isVideoUpload && existingImages >= MAX_RETURN_IMAGES) {
                throw new InvalidRequestException("Mỗi yêu cầu chỉ được đính kèm tối đa " + MAX_RETURN_IMAGES + " ảnh minh chứng");
            }
            if (existing.size() >= MAX_EVIDENCE_FILES) {
                throw new InvalidRequestException("Mỗi yêu cầu chỉ được đính kèm tối đa " + MAX_EVIDENCE_FILES + " tệp minh chứng");
            }
        }

        CloudinaryStorageService.UploadResult uploaded = cloudinaryStorageService.uploadRefundEvidence(file, accountId);
        String effectiveContentType = uploaded.getContentType() != null ? uploaded.getContentType() : normalizedType;
        boolean savedAsVideo = CloudinaryStorageService.isVideoContentType(effectiveContentType, file.getOriginalFilename());

        RefundEvidence evidence = RefundEvidence.builder()
                .refund(refund)
                .uploadedBy(uploader)
                .url(uploaded.getUrl())
                .publicId(uploaded.getPublicId())
                .fileName(file.getOriginalFilename())
                .contentType(effectiveContentType)
                .fileSize(file.getSize())
                .isDraft(refund == null)
                .build();
        RefundEvidence saved = refundEvidenceRepository.save(evidence);

        if (refund != null) {
            String mediaLabel = savedAsVideo ? "Video minh chứng" : "Ảnh minh chứng";
            if (refund.getReturnProgress() == ReturnProgressStep.NEED_MORE_INFO) {
                refund.setReturnProgress(ReturnProgressStep.PENDING_REVIEW);
                refundRepository.save(refund);
                recordHistory(refund, "EVIDENCE_SUPPLEMENTED",
                        refund.getStatus().name(), refund.getStatus().name(),
                        ReturnProgressStep.PENDING_REVIEW,
                        "Khách hàng đã bổ sung minh chứng: " + (saved.getFileName() != null ? saved.getFileName() : mediaLabel),
                        null, uploader);
                notifyBrandStaffSafely(refund,
                        "REFUND_EVIDENCE_SUPP_" + saved.getId(),
                        "Khách hàng đã bổ sung minh chứng",
                        "Yêu cầu đổi trả #" + refund.getId() + " (" + getReferenceLabel(refund) + ") vừa được bổ sung minh chứng mới.",
                        NotificationType.REFUND_UPDATED);
            } else {
                recordHistory(refund, "EVIDENCE_ADDED",
                        refund.getStatus().name(), refund.getStatus().name(),
                        refund.getReturnProgress(),
                        "Khách hàng đã tải lên minh chứng: " + (saved.getFileName() != null ? saved.getFileName() : mediaLabel),
                        null, uploader);
            }
        }

        return toEvidenceResponse(saved);
    }

    @Transactional
    public void deleteEvidence(Long evidenceId, Long accountId) {
        RefundEvidence evidence = refundEvidenceRepository.findById(evidenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tệp minh chứng"));
        if (evidence.getUploadedBy() == null || !evidence.getUploadedBy().getId().equals(accountId)) {
            throw new UnauthorizedException("Bạn không có quyền xóa tệp minh chứng này");
        }
        if (evidence.getRefund() != null && evidence.getRefund().getStatus() != RefundStatus.REQUESTED) {
            throw new InvalidRequestException("Không thể xóa minh chứng sau khi yêu cầu đã được xử lý");
        }

        String publicId = evidence.getPublicId();
        String resourceType = isVideoEvidence(evidence) ? "video" : "image";
        refundEvidenceRepository.delete(evidence);
        if (publicId != null && !publicId.isBlank()) {
            cloudinaryStorageService.deleteByPublicId(publicId, resourceType);
        }
    }

    @Scheduled(fixedDelay = 3_600_000, initialDelay = 60_000)
    @Transactional
    public void cleanupOrphanDraftEvidences() {
        Instant cutoff = Instant.now().minus(Duration.ofHours(24));
        List<RefundEvidence> orphans = refundEvidenceRepository.findByIsDraftTrueAndCreatedAtBefore(cutoff);
        if (orphans.isEmpty()) {
            return;
        }
        for (RefundEvidence evidence : orphans) {
            try {
                if (evidence.getPublicId() != null && !evidence.getPublicId().isBlank()) {
                    String resourceType = isVideoEvidence(evidence) ? "video" : "image";
                    cloudinaryStorageService.deleteByPublicId(evidence.getPublicId(), resourceType);
                }
                refundEvidenceRepository.delete(evidence);
            } catch (Exception ex) {
                log.warn("Failed to cleanup orphan draft evidence {}: {}", evidence.getId(), ex.getMessage());
            }
        }
        log.info("Cleaned up {} orphan draft refund evidences older than 24h", orphans.size());
    }

    private boolean isVideoEvidence(RefundEvidence ev) {
        if (ev == null) {
            return false;
        }
        return CloudinaryStorageService.isVideoContentType(ev.getContentType(), ev.getFileName());
    }

    // =========================================================================
    // CREATE REFUND / RETURN REQUESTS
    // =========================================================================

    @Transactional
    public Refund createOrderCancelRefund(Order order) {
        return createOrderCancelRefund(order, null, null, null);
    }

    @Transactional
    public Refund createOrderCancelRefund(Order order,
                                          String bankName,
                                          String bankAccountNumber,
                                          String bankAccountHolder) {
        return createOrderCancelRefund(order, bankName, bankAccountNumber, bankAccountHolder, null);
    }

    @Transactional
    public Refund createOrderCancelRefund(Order order,
                                          String bankName,
                                          String bankAccountNumber,
                                          String bankAccountHolder,
                                          List<Long> evidenceIds) {
        if (order.getPaymentStatus() != PaymentStatus.SUCCESS) {
            return null;
        }

        Refund existing = refundRepository.findByOrderId(order.getId()).stream()
                .filter(r -> "ORDER_CANCEL".equals(r.getRefundType())
                        && r.getStatus() != RefundStatus.FAILED
                        && r.getStatus() != RefundStatus.CANCELLED)
                .findFirst()
                .orElse(null);
        if (existing != null) {
            return existing;
        }

        List<RefundEvidence> draftEvidences = new ArrayList<>();
        if (evidenceIds != null && !evidenceIds.isEmpty()) {
            Long ownerAccountId = order.getAccount() != null ? order.getAccount().getId() : null;
            List<Long> uniqueIds = evidenceIds.stream().filter(Objects::nonNull).distinct().toList();
            if (uniqueIds.size() > MAX_EVIDENCE_FILES) {
                throw new InvalidRequestException("Chỉ được đính kèm tối đa " + MAX_EVIDENCE_FILES + " tệp minh chứng (" + MAX_RETURN_IMAGES + " ảnh và " + MAX_RETURN_VIDEOS + " video)");
            }
            for (Long eid : uniqueIds) {
                RefundEvidence ev = refundEvidenceRepository.findById(eid)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy minh chứng #" + eid));
                if (ownerAccountId == null || ev.getUploadedBy() == null || !ev.getUploadedBy().getId().equals(ownerAccountId)) {
                    throw new UnauthorizedException("Minh chứng #" + eid + " không thuộc tài khoản của bạn");
                }
                if (ev.getRefund() != null) {
                    throw new InvalidRequestException("Minh chứng #" + eid + " đã được gắn vào yêu cầu khác");
                }
                draftEvidences.add(ev);
            }
            long videoCount = draftEvidences.stream().filter(this::isVideoEvidence).count();
            long imageCount = draftEvidences.size() - videoCount;
            if (imageCount > MAX_RETURN_IMAGES) {
                throw new InvalidRequestException("Chỉ được đính kèm tối đa " + MAX_RETURN_IMAGES + " hình ảnh minh chứng");
            }
            if (videoCount > MAX_RETURN_VIDEOS) {
                throw new InvalidRequestException("Chỉ được đính kèm tối đa " + MAX_RETURN_VIDEOS + " video minh chứng");
            }
        }

        PaymentTransaction tx = paymentTransactionRepository
                .findTopByOrderIdOrderByTransactionAtDesc(order.getId())
                .orElse(null);

        Refund refund = Refund.builder()
                .order(order)
                .transaction(tx)
                .refundType("ORDER_CANCEL")
                .amount(order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO)
                .reasonCode("ORDER_CANCELLED")
                .reasonDetail(order.getCancelReason())
                .status(RefundStatus.REQUESTED)
                .returnProgress(ReturnProgressStep.PENDING_REVIEW)
                .policyApplied("ORDER_CANCEL_REFUND")
                .voucherHandled(true) // Order.cancel() already returns voucher on PAID order cancel
                .bankName(trimOrNull(bankName))
                .bankAccountNumber(trimOrNull(bankAccountNumber))
                .bankAccountHolder(trimOrNull(bankAccountHolder))
                .build();
        Refund saved = refundRepository.save(refund);

        for (RefundEvidence ev : draftEvidences) {
            ev.setRefund(saved);
            ev.setIsDraft(false);
            refundEvidenceRepository.save(ev);
        }

        String historyNote = "Tạo yêu cầu hoàn tiền do hủy đơn hàng " + order.getOrderCode();
        if (!draftEvidences.isEmpty()) {
            long videoCount = draftEvidences.stream().filter(this::isVideoEvidence).count();
            long imageCount = draftEvidences.size() - videoCount;
            historyNote += " kèm " + imageCount + " ảnh và " + videoCount + " video minh chứng";
        }

        recordHistory(saved, "CREATED", null, RefundStatus.REQUESTED.name(),
                ReturnProgressStep.PENDING_REVIEW,
                historyNote,
                null, order.getAccount());

        notifyAccountSafely(order.getAccount(),
                "REFUND_CREATED_" + saved.getId() + "_CLIENT",
                "Yêu cầu hoàn tiền đã được tạo",
                "Yêu cầu hoàn tiền cho đơn hàng " + order.getOrderCode() + " đã được ghi nhận và đang chờ duyệt.",
                NotificationType.REFUND_CREATED, "REFUND", saved.getId(), "/returns");
        notifyBrandStaffSafely(saved,
                "REFUND_CREATED_" + saved.getId(),
                "Có yêu cầu hoàn tiền đơn hủy mới",
                "Đơn hàng " + order.getOrderCode() + " vừa hủy sau thanh toán và tạo yêu cầu hoàn tiền #" + saved.getId(),
                NotificationType.REFUND_CREATED);
        return saved;
    }

    @Transactional
    public Refund createBookingCancelRefund(Booking booking) {
        if (booking.getTotalPrice() == null || booking.getTotalPrice().compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }

        Refund existing = refundRepository.findByBookingId(booking.getId()).stream()
                .filter(r -> "BOOKING_CANCEL".equals(r.getRefundType())
                        && r.getStatus() != RefundStatus.FAILED
                        && r.getStatus() != RefundStatus.CANCELLED)
                .findFirst()
                .orElse(null);
        if (existing != null) {
            return existing;
        }

        Refund refund = Refund.builder()
                .booking(booking)
                .refundType("BOOKING_CANCEL")
                .amount(booking.getTotalPrice())
                .reasonCode("BOOKING_CANCELLED")
                .reasonDetail(booking.getCancelReason())
                .status(RefundStatus.REQUESTED)
                .returnProgress(ReturnProgressStep.PENDING_REVIEW)
                .policyApplied("BOOKING_CANCEL_REFUND")
                .voucherHandled(true)
                .build();
        Refund saved = refundRepository.save(refund);

        recordHistory(saved, "CREATED", null, RefundStatus.REQUESTED.name(),
                ReturnProgressStep.PENDING_REVIEW,
                "Tạo yêu cầu hoàn tiền do hủy lịch hẹn " + booking.getBookingCode(),
                null, booking.getAccount());

        notifyAccountSafely(booking.getAccount(),
                "REFUND_CREATED_" + saved.getId() + "_CLIENT",
                "Yêu cầu hoàn tiền lịch hẹn đã được tạo",
                "Yêu cầu hoàn tiền cho lịch hẹn " + booking.getBookingCode() + " đã được ghi nhận và đang chờ duyệt.",
                NotificationType.REFUND_CREATED, "REFUND", saved.getId(), "/returns");
        notifyBrandStaffSafely(saved,
                "REFUND_CREATED_" + saved.getId(),
                "Có yêu cầu hoàn tiền lịch hẹn mới",
                "Lịch hẹn " + booking.getBookingCode() + " vừa hủy và tạo yêu cầu hoàn tiền #" + saved.getId(),
                NotificationType.REFUND_CREATED);
        return saved;
    }

    @Transactional
    public RefundResponse requestOrderReturn(Long orderId, Long accountId, String reason) {
        return requestOrderReturn(orderId, accountId, reason, null, null);
    }

    @Transactional
    public RefundResponse requestOrderReturn(Long orderId,
                                             Long accountId,
                                             String reason,
                                             List<Long> evidenceIds,
                                             BigDecimal requestedAmount) {
        return requestOrderReturn(orderId, accountId, reason, evidenceIds, requestedAmount, null, null, null);
    }

    @Transactional
    public RefundResponse requestOrderReturn(Long orderId,
                                             Long accountId,
                                             String reason,
                                             List<Long> evidenceIds,
                                             BigDecimal requestedAmount,
                                             String bankName,
                                             String bankAccountNumber,
                                             String bankAccountHolder) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getAccount().getId().equals(accountId)) {
            throw new InvalidRequestException("Cannot request return for another user's order");
        }
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new InvalidRequestException("Only completed orders can be returned");
        }
        Instant completedRef = order.getCompletedAt() != null ? order.getCompletedAt() : order.getUpdatedAt();
        if (completedRef != null
                && Duration.between(completedRef, Instant.now()).toDays() > RETURN_WINDOW_DAYS) {
            throw new InvalidRequestException("Đơn hàng đã quá thời hạn 7 ngày kể từ khi hoàn thành để yêu cầu trả hàng");
        }

        boolean hasActiveReturn = refundRepository.findByOrderId(orderId).stream()
                .anyMatch(r -> "ORDER_RETURN".equals(r.getRefundType())
                        && r.getStatus() != RefundStatus.FAILED
                        && r.getStatus() != RefundStatus.CANCELLED);
        if (hasActiveReturn) {
            throw new InvalidRequestException("A return request already exists for this order");
        }

        BigDecimal maxRefundable = computeMaxRefundableAmount(order);
        if (maxRefundable.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException("Đơn hàng đã được hoàn hết số tiền thanh toán");
        }
        BigDecimal effectiveAmount = requestedAmount != null ? requestedAmount : maxRefundable;
        if (effectiveAmount.compareTo(BigDecimal.ZERO) <= 0 || effectiveAmount.compareTo(maxRefundable) > 0) {
            throw new InvalidRequestException("Số tiền yêu cầu hoàn phải lớn hơn 0 và không vượt quá " + formatMoney(maxRefundable));
        }

        List<RefundEvidence> draftEvidences = new ArrayList<>();
        if (evidenceIds != null && !evidenceIds.isEmpty()) {
            List<Long> uniqueIds = evidenceIds.stream().filter(Objects::nonNull).distinct().toList();
            if (uniqueIds.size() > MAX_EVIDENCE_FILES) {
                throw new InvalidRequestException("Chỉ được đính kèm tối đa " + MAX_EVIDENCE_FILES + " tệp minh chứng (" + MAX_RETURN_IMAGES + " ảnh và " + MAX_RETURN_VIDEOS + " video)");
            }
            for (Long eid : uniqueIds) {
                RefundEvidence ev = refundEvidenceRepository.findById(eid)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy minh chứng #" + eid));
                if (ev.getUploadedBy() == null || !ev.getUploadedBy().getId().equals(accountId)) {
                    throw new UnauthorizedException("Minh chứng #" + eid + " không thuộc tài khoản của bạn");
                }
                if (ev.getRefund() != null) {
                    throw new InvalidRequestException("Minh chứng #" + eid + " đã được gắn vào yêu cầu khác");
                }
                draftEvidences.add(ev);
            }
        }

        long videoCount = draftEvidences.stream().filter(this::isVideoEvidence).count();
        long imageCount = draftEvidences.size() - videoCount;
        if (imageCount < MIN_RETURN_IMAGES || videoCount < MIN_RETURN_VIDEOS) {
            throw new InvalidRequestException(
                    "Vui lòng đính kèm tối thiểu 3 hình ảnh và 1 video về sản phẩm trước khi gửi yêu cầu trả hàng");
        }
        if (imageCount > MAX_RETURN_IMAGES) {
            throw new InvalidRequestException("Chỉ được đính kèm tối đa 5 hình ảnh minh chứng");
        }
        if (videoCount > MAX_RETURN_VIDEOS) {
            throw new InvalidRequestException("Chỉ được đính kèm tối đa 1 video minh chứng");
        }

        String cleanBankName = trimOrNull(bankName);
        String cleanBankAccountNumber = trimOrNull(bankAccountNumber);
        String cleanBankAccountHolder = trimOrNull(bankAccountHolder);
        if (!isPayPalOrder(order)
                && (cleanBankName == null || cleanBankAccountNumber == null || cleanBankAccountHolder == null)) {
            throw new InvalidRequestException(
                    "Vui lòng cung cấp đầy đủ thông tin tài khoản ngân hàng (Tên ngân hàng, Số tài khoản, Tên chủ tài khoản) để nhận hoàn tiền");
        }

        PaymentTransaction tx = paymentTransactionRepository
                .findTopByOrderIdOrderByTransactionAtDesc(order.getId())
                .orElse(null);

        Refund refund = Refund.builder()
                .order(order)
                .transaction(tx)
                .refundType("ORDER_RETURN")
                .amount(effectiveAmount)
                .reasonCode("ORDER_RETURN")
                .reasonDetail(reason)
                .status(RefundStatus.REQUESTED)
                .returnProgress(ReturnProgressStep.PENDING_REVIEW)
                .policyApplied("RETURN_7_DAYS")
                .voucherHandled(false)
                .bankName(cleanBankName)
                .bankAccountNumber(cleanBankAccountNumber)
                .bankAccountHolder(cleanBankAccountHolder)
                .build();
        refund = refundRepository.save(refund);

        for (RefundEvidence ev : draftEvidences) {
            ev.setRefund(refund);
            ev.setIsDraft(false);
            refundEvidenceRepository.save(ev);
        }

        recordHistory(refund, "CREATED", null, RefundStatus.REQUESTED.name(),
                ReturnProgressStep.PENDING_REVIEW,
                "Khách hàng gửi yêu cầu trả hàng kèm " + imageCount + " ảnh và " + videoCount + " video minh chứng"
                        + (reason != null && !reason.isBlank() ? ". Lý do: " + reason.trim() : ""),
                null, order.getAccount());

        notifyAccountSafely(order.getAccount(),
                "REFUND_CREATED_" + refund.getId() + "_CLIENT",
                "Yêu cầu trả hàng đã được gửi",
                "Yêu cầu trả hàng và hoàn tiền cho đơn hàng " + order.getOrderCode() + " đang chờ xét duyệt.",
                NotificationType.REFUND_CREATED, "REFUND", refund.getId(), "/returns");
        notifyBrandStaffSafely(refund,
                "REFUND_CREATED_" + refund.getId(),
                "Yêu cầu trả hàng mới từ khách hàng",
                "Đơn hàng " + order.getOrderCode() + " có yêu cầu trả hàng #" + refund.getId() + " cần xét duyệt.",
                NotificationType.REFUND_CREATED);

        return toResponse(refund, false);
    }

    @Transactional
    public RefundResponse cancelRefundByUser(Long refundId, Long accountId) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));

        Account owner = getRefundOwner(refund);
        if (owner == null || !owner.getId().equals(accountId)) {
            throw new InvalidRequestException("Cannot cancel another user's refund request");
        }
        if (refund.getStatus() != RefundStatus.REQUESTED) {
            throw new InvalidRequestException("Chỉ có thể hủy yêu cầu hoàn tiền khi đang ở trạng thái Chờ duyệt");
        }
        if ("ORDER_CANCEL".equals(refund.getRefundType()) || "BOOKING_CANCEL".equals(refund.getRefundType())) {
            throw new InvalidRequestException("Không thể hủy yêu cầu hoàn tiền của đơn đã hủy");
        }

        String fromStatus = refund.getStatus().name();
        refund.cancel();
        refund.setReturnProgress(ReturnProgressStep.CANCELLED);
        Refund saved = refundRepository.save(refund);

        recordHistory(saved, "CANCELLED_BY_CLIENT", fromStatus, RefundStatus.CANCELLED.name(),
                ReturnProgressStep.CANCELLED,
                "Khách hàng tự hủy yêu cầu trả hàng",
                null, owner);
        notifyBrandStaffSafely(saved,
                "REFUND_CANCELLED_BY_CLIENT_" + saved.getId(),
                "Khách hàng đã hủy yêu cầu trả hàng",
                "Khách hàng đã hủy yêu cầu trả hàng #" + saved.getId() + " (" + getReferenceLabel(saved) + ").",
                NotificationType.REFUND_UPDATED);
        return toResponse(saved, false);
    }

    @Transactional
    public RefundResponse updateRefundBankInfo(Long refundId, Long accountId, UpdateRefundBankInfoRequest request) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hoàn tiền"));
        Account owner = getRefundOwner(refund);
        if (owner == null || !owner.getId().equals(accountId)) {
            throw new UnauthorizedException("Bạn không có quyền cập nhật thông tin ngân hàng cho yêu cầu này");
        }
        if (refund.getStatus() == RefundStatus.SUCCESS || refund.getStatus() == RefundStatus.CANCELLED) {
            throw new InvalidRequestException("Không thể cập nhật tài khoản ngân hàng khi yêu cầu đã hoàn tất hoặc đã hủy");
        }
        String bankName = request != null ? trimOrNull(request.getBankName()) : null;
        String bankAccountNumber = request != null ? trimOrNull(request.getBankAccountNumber()) : null;
        String bankAccountHolder = request != null ? trimOrNull(request.getBankAccountHolder()) : null;
        if (bankName == null || bankAccountNumber == null || bankAccountHolder == null) {
            throw new InvalidRequestException("Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản");
        }

        refund.setBankName(bankName);
        refund.setBankAccountNumber(bankAccountNumber);
        refund.setBankAccountHolder(bankAccountHolder);
        Refund saved = refundRepository.save(refund);

        recordHistory(saved, "BANK_INFO_UPDATED",
                saved.getStatus().name(), saved.getStatus().name(),
                saved.getReturnProgress(),
                "Khách hàng cập nhật tài khoản nhận hoàn tiền: " + bankName + " - " + bankAccountNumber + " (" + bankAccountHolder + ")",
                null, owner);
        return toResponse(saved, false);
    }

    // =========================================================================
    // UC07: TRACKING & QUERYING (WITH ROLE-BASED INTERNAL NOTE MASKING)
    // =========================================================================

    @Transactional(readOnly = true)
    public RefundResponse getRefundDetail(Long refundId) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hoàn tiền"));
        Account current = getCurrentAccount();
        boolean includeInternal = false;

        if (current.isAdmin()) {
            includeInternal = true;
        } else if (current.isStaff()) {
            Long scopedBrandId = staffBrandAccessService.getScopedBrandIdOrNull();
            if (scopedBrandId != null && !belongsToBrand(refund, scopedBrandId)) {
                throw new UnauthorizedException("Bạn chỉ có thể xem yêu cầu hoàn tiền thuộc thương hiệu của mình");
            }
            includeInternal = true;
        } else {
            Account owner = getRefundOwner(refund);
            if (owner == null || !owner.getId().equals(current.getId())) {
                throw new UnauthorizedException("Bạn không có quyền xem yêu cầu hoàn tiền này");
            }
        }
        return toResponse(refund, includeInternal);
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> getUserRefunds(Long accountId) {
        List<Refund> fromOrders = refundRepository.findByOrderAccountId(accountId);
        List<Refund> fromBookings = refundRepository.findByBookingAccountId(accountId);

        List<Refund> all = new ArrayList<>();
        all.addAll(fromOrders);
        all.addAll(fromBookings);
        all.sort(Comparator.comparing(Refund::getRequestedAt).reversed());
        return all.stream().map(r -> toResponse(r, false)).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> getRefundsByOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        Account current = getCurrentAccount();
        boolean includeInternal = current.isAdmin() || current.isStaff();
        if (!current.isAdmin()) {
            if (current.isStaff()) {
                if (!staffBrandAccessService.canViewOrder(order)) {
                    throw new InvalidRequestException("You can only view refunds for orders containing your brand devices");
                }
            } else if (!order.getAccount().getId().equals(current.getId())) {
                throw new InvalidRequestException("Cannot view refunds for another user's order");
            }
        }
        return refundRepository.findByOrderId(orderId).stream()
                .sorted(Comparator.comparing(Refund::getRequestedAt).reversed())
                .map(r -> toResponse(r, includeInternal))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> getRefundsByBooking(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
        Account current = getCurrentAccount();
        boolean includeInternal = current.isAdmin() || current.isStaff();
        if (!current.isAdmin()) {
            if (current.isStaff()) {
                if (!staffBrandAccessService.belongsToCurrentBrand(booking.getDevice())) {
                    throw new InvalidRequestException("You can only view refunds for your brand bookings");
                }
            } else if (!booking.getAccount().getId().equals(current.getId())) {
                throw new InvalidRequestException("Cannot view refunds for another user's booking");
            }
        }
        return refundRepository.findByBookingId(bookingId).stream()
                .sorted(Comparator.comparing(Refund::getRequestedAt).reversed())
                .map(r -> toResponse(r, includeInternal))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> getAllRefunds() {
        return refundRepository.findAll().stream()
                .sorted(Comparator.comparing(Refund::getRequestedAt).reversed())
                .map(r -> toResponse(r, true))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RefundResponse> getStaffRefunds() {
        Long scopedBrandId = staffBrandAccessService.getScopedBrandIdOrNull();
        return refundRepository.findAll().stream()
                .filter(r -> scopedBrandId == null || belongsToBrand(r, scopedBrandId))
                .sorted(Comparator.comparing(Refund::getRequestedAt).reversed())
                .map(r -> toResponse(r, true))
                .collect(Collectors.toList());
    }

    // =========================================================================
    // UC10: REVIEW RETURN / REFUND REQUEST (APPROVE | REQUEST_MORE_INFO | REJECT)
    // =========================================================================

    @Transactional
    public RefundResponse reviewRefund(Long refundId, ReviewRefundRequest request, Account actor) {
        if (request == null || request.getDecision() == null || request.getDecision().isBlank()) {
            throw new InvalidRequestException("Vui lòng chọn quyết định xét duyệt (APPROVE, REQUEST_MORE_INFO, hoặc REJECT)");
        }

        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));
        if (actor.isStaff() && !actor.isAdmin()) {
            verifyStaffCanManageRefund(refund);
        }

        String decision = request.getDecision().trim().toUpperCase(Locale.ROOT);
        String fromStatus = refund.getStatus().name();
        String instruction = request.getInstruction() != null && !request.getInstruction().isBlank()
                ? request.getInstruction().trim() : null;
        String internalNote = request.getInternalNote() != null && !request.getInternalNote().isBlank()
                ? request.getInternalNote().trim() : null;
        String policy = request.getPolicyApplied() != null && !request.getPolicyApplied().isBlank()
                ? request.getPolicyApplied().trim() : null;

        switch (decision) {
            case "APPROVE" -> {
                if (refund.getStatus() != RefundStatus.REQUESTED) {
                    throw new InvalidRequestException("Chỉ có thể phê duyệt yêu cầu đang ở trạng thái Chờ duyệt");
                }
                // Verify real payment status on order before approving
                if (refund.getOrder() != null && refund.getOrder().getPaymentStatus() != PaymentStatus.SUCCESS) {
                    throw new InvalidRequestException("Đơn hàng chưa có giao dịch thanh toán thành công, không đủ điều kiện hoàn tiền");
                }

                refund.approve(actor);
                ReturnProgressStep nextStep = "ORDER_RETURN".equals(refund.getRefundType())
                        ? ReturnProgressStep.APPROVED_WAITING_RETURN
                        : ReturnProgressStep.READY_FOR_REFUND;
                refund.setReturnProgress(nextStep);
                if (instruction != null) {
                    refund.setReviewInstruction(instruction);
                }
                if (internalNote != null) {
                    refund.setInternalNote(internalNote);
                }
                if (policy != null) {
                    refund.setPolicyApplied(policy);
                }

                Refund saved = refundRepository.save(refund);
                String publicNote = instruction != null
                        ? "Yêu cầu đã được phê duyệt. Hướng dẫn: " + instruction
                        : ("ORDER_RETURN".equals(saved.getRefundType())
                        ? "Yêu cầu trả hàng đã được phê duyệt. Vui lòng gửi trả thiết bị theo hướng dẫn."
                        : "Yêu cầu hoàn tiền đã được phê duyệt và chuyển sang bước sẵn sàng giải ngân.");
                recordHistory(saved, "REVIEW_APPROVED", fromStatus, RefundStatus.APPROVED.name(),
                        nextStep, publicNote, internalNote, actor);

                Account owner = getRefundOwner(saved);
                notifyAccountSafely(owner,
                        "REFUND_APPROVED_" + saved.getId() + "_" + System.currentTimeMillis(),
                        "Yêu cầu đổi trả / hoàn tiền đã được duyệt",
                        publicNote,
                        NotificationType.REFUND_UPDATED, "REFUND", saved.getId(), "/returns");

                if (nextStep == ReturnProgressStep.READY_FOR_REFUND) {
                    notifyAdminsSafely(saved,
                            "REFUND_READY_FOR_ADMIN_" + saved.getId(),
                            "Yêu cầu hoàn tiền sẵn sàng giải ngân",
                            "Yêu cầu #" + saved.getId() + " (" + getReferenceLabel(saved) + ") đã sẵn sàng để thực hiện hoàn tiền.",
                            NotificationType.REFUND_UPDATED);
                }
                return toResponse(saved, true);
            }
            case "REQUEST_MORE_INFO" -> {
                if (refund.getStatus() != RefundStatus.REQUESTED) {
                    throw new InvalidRequestException("Chỉ có thể yêu cầu bổ sung minh chứng khi đang ở trạng thái Chờ duyệt");
                }
                String effectiveInstruction = instruction != null ? instruction
                        : (request.getReason() != null && !request.getReason().isBlank() ? request.getReason().trim() : null);
                if (effectiveInstruction == null) {
                    throw new InvalidRequestException("Vui lòng nhập nội dung hướng dẫn bổ sung minh chứng cho khách hàng");
                }

                refund.setProcessedByAdmin(actor);
                refund.setReturnProgress(ReturnProgressStep.NEED_MORE_INFO);
                refund.setReviewInstruction(effectiveInstruction);
                if (internalNote != null) {
                    refund.setInternalNote(internalNote);
                }

                Refund saved = refundRepository.save(refund);
                recordHistory(saved, "REQUEST_MORE_INFO", fromStatus, RefundStatus.REQUESTED.name(),
                        ReturnProgressStep.NEED_MORE_INFO,
                        "Yêu cầu khách hàng bổ sung minh chứng: " + effectiveInstruction,
                        internalNote, actor);

                Account owner = getRefundOwner(saved);
                notifyAccountSafely(owner,
                        "REFUND_MORE_INFO_" + saved.getId() + "_" + System.currentTimeMillis(),
                        "Cần bổ sung minh chứng đổi trả",
                        "Yêu cầu #" + saved.getId() + " (" + getReferenceLabel(saved) + ") cần bổ sung thêm minh chứng: " + effectiveInstruction,
                        NotificationType.REFUND_UPDATED, "REFUND", saved.getId(), "/returns");
                return toResponse(saved, true);
            }
            case "REJECT" -> {
                if (refund.getStatus() != RefundStatus.REQUESTED
                        && refund.getStatus() != RefundStatus.APPROVED
                        && refund.getStatus() != RefundStatus.PROCESSING) {
                    throw new InvalidRequestException("Không thể từ chối yêu cầu ở trạng thái hiện tại: " + refund.getStatus());
                }
                if (actor.isStaff() && !actor.isAdmin() && refund.getStatus() != RefundStatus.REQUESTED) {
                    throw new InvalidRequestException("Brand Staff chỉ có thể từ chối yêu cầu khi đang ở trạng thái Chờ duyệt");
                }
                String reason = request.getReason() != null && !request.getReason().isBlank()
                        ? request.getReason().trim()
                        : (instruction != null ? instruction : null);
                if (reason == null) {
                    throw new InvalidRequestException("Vui lòng nhập lý do từ chối yêu cầu đổi trả / hoàn tiền");
                }

                refund.setProcessedByAdmin(actor);
                refund.markFailed(reason);
                refund.setReturnProgress(ReturnProgressStep.REJECTED);
                if (internalNote != null) {
                    refund.setInternalNote(internalNote);
                }

                Refund saved = refundRepository.save(refund);
                recordHistory(saved, "REVIEW_REJECTED", fromStatus, RefundStatus.FAILED.name(),
                        ReturnProgressStep.REJECTED,
                        "Yêu cầu bị từ chối. Lý do: " + reason,
                        internalNote, actor);

                Account owner = getRefundOwner(saved);
                notifyAccountSafely(owner,
                        "REFUND_REJECTED_" + saved.getId() + "_" + System.currentTimeMillis(),
                        "Yêu cầu đổi trả / hoàn tiền bị từ chối",
                        "Yêu cầu cho " + getReferenceLabel(saved) + " đã bị từ chối. Lý do: " + reason,
                        NotificationType.REFUND_FAILED, "REFUND", saved.getId(), "/returns");
                return toResponse(saved, true);
            }
            default -> throw new InvalidRequestException("Quyết định xét duyệt không hợp lệ: " + decision);
        }
    }

    /** Backwards-compatible wrapper for PUT /{id}/approve */
    @Transactional
    public RefundResponse approveRefund(Long refundId, Account actor) {
        return reviewRefund(refundId, ReviewRefundRequest.builder().decision("APPROVE").build(), actor);
    }

    /** Backwards-compatible wrapper for PUT /{id}/failed */
    @Transactional
    public RefundResponse markRefundFailed(Long refundId, String reason, Account actor) {
        String finalReason = (reason != null && !reason.isBlank()) ? reason.trim() : "Không đủ điều kiện hoàn tiền";
        return reviewRefund(refundId, ReviewRefundRequest.builder()
                .decision("REJECT")
                .reason(finalReason)
                .build(), actor);
    }

    // =========================================================================
    // UC11: UPDATE RETURN PROGRESS (FORWARD-ONLY STATE MACHINE)
    // =========================================================================

    @Transactional
    public RefundResponse updateReturnProgress(Long refundId, UpdateReturnProgressRequest request, Account actor) {
        if (request == null) {
            throw new InvalidRequestException("Thiếu dữ liệu cập nhật tiến trình");
        }
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));
        if (!"ORDER_RETURN".equals(refund.getRefundType())) {
            throw new InvalidRequestException("Chỉ yêu cầu trả hàng (ORDER_RETURN) mới có tiến trình nhận & kiểm tra hàng trả");
        }
        if (actor.isStaff() && !actor.isAdmin()) {
            verifyStaffCanManageRefund(refund);
        }
        if (refund.getStatus() != RefundStatus.APPROVED) {
            throw new InvalidRequestException("Chỉ có thể cập nhật tiến trình khi yêu cầu đã được duyệt và chưa hoàn tiền");
        }

        ReturnProgressStep currentStep = refund.getReturnProgress() != null
                ? refund.getReturnProgress()
                : ReturnProgressStep.APPROVED_WAITING_RETURN;
        ReturnProgressStep targetStep = request.getStep();
        String note = request.getNote() != null && !request.getNote().isBlank() ? request.getNote().trim() : null;
        String internalNote = request.getInternalNote() != null && !request.getInternalNote().isBlank()
                ? request.getInternalNote().trim() : null;

        // Note-only update without changing step
        if (targetStep == null || targetStep == currentStep) {
            if (note == null && internalNote == null) {
                throw new InvalidRequestException("Vui lòng chọn bước tiếp theo hoặc nhập ghi chú cập nhật");
            }
            if (internalNote != null) {
                refund.setInternalNote(internalNote);
            }
            Refund saved = refundRepository.save(refund);
            recordHistory(saved, "PROGRESS_NOTE", saved.getStatus().name(), saved.getStatus().name(),
                    currentStep, note != null ? note : "Cập nhật ghi chú xử lý nội bộ", internalNote, actor);
            return toResponse(saved, true);
        }

        // Enforce strict forward-only transitions (UC11)
        if (!isValidReturnProgressTransition(currentStep, targetStep)) {
            throw new InvalidRequestException(
                    "Không thể chuyển tiến trình từ " + currentStep + " sang " + targetStep
                            + ". Vui lòng thực hiện đúng thứ tự từng bước.");
        }

        if (internalNote != null) {
            refund.setInternalNote(internalNote);
        }
        refund.setProcessedByAdmin(actor);

        if (targetStep == ReturnProgressStep.REJECTED) {
            if (note == null) {
                throw new InvalidRequestException("Vui lòng nhập lý do từ chối khi kiểm tra hàng trả không đạt yêu cầu");
            }
            String fromStatus = refund.getStatus().name();
            refund.markFailed(note);
            refund.setReturnProgress(ReturnProgressStep.REJECTED);
            Refund saved = refundRepository.save(refund);

            recordHistory(saved, "INSPECTION_REJECTED", fromStatus, RefundStatus.FAILED.name(),
                    ReturnProgressStep.REJECTED,
                    "Hàng hoàn trả không đạt điều kiện: " + note, internalNote, actor);

            notifyAccountSafely(getRefundOwner(saved),
                    "REFUND_INSPECTION_REJECTED_" + saved.getId() + "_" + System.currentTimeMillis(),
                    "Sản phẩm hoàn trả không đạt điều kiện",
                    "Yêu cầu đổi trả #" + saved.getId() + " (" + getReferenceLabel(saved) + ") bị từ chối sau kiểm tra. Lý do: " + note,
                    NotificationType.REFUND_FAILED, "REFUND", saved.getId(), "/returns");
            return toResponse(saved, true);
        }

        refund.setReturnProgress(targetStep);
        Refund saved = refundRepository.save(refund);

        String stepLabel = describeProgressStep(targetStep);
        String historyNote = note != null ? stepLabel + " — " + note : stepLabel;
        recordHistory(saved, "PROGRESS_UPDATED", saved.getStatus().name(), saved.getStatus().name(),
                targetStep, historyNote, internalNote, actor);

        notifyAccountSafely(getRefundOwner(saved),
                "REFUND_PROGRESS_" + saved.getId() + "_" + targetStep.name() + "_" + System.currentTimeMillis(),
                "Cập nhật tiến trình đổi trả",
                "Yêu cầu #" + saved.getId() + " (" + getReferenceLabel(saved) + "): " + historyNote,
                NotificationType.REFUND_UPDATED, "REFUND", saved.getId(), "/returns");

        if (targetStep == ReturnProgressStep.READY_FOR_REFUND) {
            notifyAdminsSafely(saved,
                    "REFUND_READY_FOR_ADMIN_" + saved.getId(),
                    "Yêu cầu đổi trả đã đủ điều kiện hoàn tiền",
                    "Yêu cầu #" + saved.getId() + " (" + getReferenceLabel(saved) + ") đã qua kiểm tra hàng và sẵn sàng giải ngân hoàn tiền.",
                    NotificationType.REFUND_UPDATED);
        }

        return toResponse(saved, true);
    }

    private boolean isValidReturnProgressTransition(ReturnProgressStep from, ReturnProgressStep to) {
        return switch (from) {
            case APPROVED_WAITING_RETURN -> to == ReturnProgressStep.ITEM_RECEIVED || to == ReturnProgressStep.REJECTED;
            case ITEM_RECEIVED -> to == ReturnProgressStep.INSPECTING || to == ReturnProgressStep.REJECTED;
            case INSPECTING -> to == ReturnProgressStep.READY_FOR_REFUND || to == ReturnProgressStep.REJECTED;
            default -> false;
        };
    }

    private String describeProgressStep(ReturnProgressStep step) {
        return switch (step) {
            case APPROVED_WAITING_RETURN -> "Đã duyệt — đang chờ khách gửi trả hàng";
            case ITEM_RECEIVED -> "Đã nhận được hàng khách hoàn trả";
            case INSPECTING -> "Đang kiểm tra tình trạng sản phẩm hoàn trả";
            case READY_FOR_REFUND -> "Kiểm tra đạt yêu cầu — sẵn sàng hoàn tiền";
            case COMPLETED -> "Đã hoàn tất đổi trả và hoàn tiền";
            case REJECTED -> "Từ chối đổi trả";
            default -> step.name();
        };
    }

    // =========================================================================
    // UC12: EXECUTE REFUND (ZALOPAY /v2/refund OR MANUAL SETTLEMENT, PARTIAL & CAP)
    // =========================================================================

    @Transactional
    public RefundResponse executeRefund(Long refundId, ExecuteRefundRequest request, Account admin) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));

        // Idempotency guard: if already SUCCESS or PROCESSING, do not send duplicate gateway request
        if (refund.getStatus() == RefundStatus.SUCCESS || refund.getStatus() == RefundStatus.PROCESSING) {
            return toResponse(refund, true);
        }

        boolean isRetryableGatewayFailure = refund.getStatus() == RefundStatus.FAILED
                && refund.getReturnProgress() != ReturnProgressStep.REJECTED;

        if (refund.getStatus() != RefundStatus.APPROVED && !isRetryableGatewayFailure) {
            throw new InvalidRequestException("Yêu cầu hoàn tiền phải được phê duyệt (APPROVED) trước khi thực hiện hoàn tiền");
        }
        if ("ORDER_RETURN".equals(refund.getRefundType())
                && refund.getReturnProgress() != null
                && refund.getReturnProgress() != ReturnProgressStep.READY_FOR_REFUND) {
            throw new InvalidRequestException("Yêu cầu trả hàng cần hoàn tất kiểm tra hàng và đạt trạng thái Sẵn sàng hoàn tiền (READY_FOR_REFUND) trước khi giải ngân");
        }

        BigDecimal maxRefundable = computeMaxRefundableForRefund(refund);
        BigDecimal targetAmount = (request != null && request.getAmount() != null)
                ? request.getAmount()
                : refund.getAmount();
        if (targetAmount == null || targetAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException("Số tiền hoàn phải lớn hơn 0");
        }
        if (maxRefundable.compareTo(BigDecimal.ZERO) > 0 && targetAmount.compareTo(maxRefundable) > 0) {
            throw new InvalidRequestException("Số tiền hoàn (" + formatMoney(targetAmount)
                    + ") vượt quá hạn mức còn lại được phép hoàn (" + formatMoney(maxRefundable) + ")");
        }

        refund.setAmount(targetAmount);
        refund.setProcessedByAdmin(admin);
        String note = request != null && request.getNote() != null && !request.getNote().isBlank()
                ? request.getNote().trim() : null;

        boolean isPayPal = isPayPalRefund(refund);
        String zpTransId = isPayPal ? null : extractZaloPayTransId(refund);
        boolean manualMode = (request != null && Boolean.TRUE.equals(request.getManualMode()))
                || (!isPayPal && (zpTransId == null || zpTransId.isBlank()));

        if (manualMode) {
            if (isRetryableGatewayFailure) {
                refund.setExternalRefundId("RF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            }
            String bankSummary = formatBankSummary(refund);
            String finalNote = note != null ? note : "Admin xác nhận hoàn tiền thủ công";
            if (bankSummary != null && !finalNote.contains(refund.getBankAccountNumber())) {
                finalNote = finalNote + " — TK nhận: " + bankSummary;
            }
            finalizeRefundSuccess(refund, admin, finalNote);
            return toResponse(refund, true);
        }

        if (isPayPal) {
            String captureId = extractPayPalCaptureId(refund);
            if (captureId == null || captureId.isBlank()) {
                throw new InvalidRequestException("Không tìm thấy mã capture PayPal để hoàn tiền tự động");
            }
            String capturedUsd = extractPayPalCapturedUsd(refund);
            BigDecimal orderTotalVnd = refund.getOrder() != null ? refund.getOrder().getTotalAmount() : targetAmount;
            String fromStatus = refund.getStatus().name();
            refund.process();
            refund = refundRepository.save(refund);

            recordHistory(refund, "PAYPAL_REFUND_INITIATED", fromStatus, RefundStatus.PROCESSING.name(),
                    refund.getReturnProgress(),
                    "Gửi lệnh hoàn tiền " + formatMoney(targetAmount) + " qua PayPal API (capture: " + captureId + ")",
                    note, admin);

            PayPalService.PayPalRefundResult ppResult = payPalService.refundCapture(
                    captureId,
                    targetAmount,
                    orderTotalVnd,
                    capturedUsd,
                    "Carevia refund " + getReferenceLabel(refund)
            );
            reconcilePayPalRefundResult(refund, ppResult, admin, note);
            return toResponse(refund, true);
        }

        // Execute live ZaloPay /v2/refund (generate fresh m_refund_id when retrying after gateway failure)
        String mRefundId = (!isRetryableGatewayFailure
                && refund.getExternalRefundId() != null && !refund.getExternalRefundId().isBlank()
                && !refund.getExternalRefundId().startsWith("RF-"))
                ? refund.getExternalRefundId()
                : zaloPayService.generateMRefundId();

        String fromStatus = refund.getStatus().name();
        refund.setExternalRefundId(mRefundId);
        refund.process(); // status = PROCESSING
        refund = refundRepository.save(refund);

        recordHistory(refund, "ZALOPAY_REFUND_INITIATED", fromStatus, RefundStatus.PROCESSING.name(),
                refund.getReturnProgress(),
                "Gửi lệnh hoàn tiền " + formatMoney(targetAmount) + " qua ZaloPay (m_refund_id: " + mRefundId + ")",
                note, admin);

        ZaloPayService.ZaloPayRefundResult result = zaloPayService.createZaloPayRefund(
                zpTransId,
                targetAmount.longValue(),
                "Carevia hoan tien " + getReferenceLabel(refund),
                mRefundId
        );
        reconcileZaloPayRefundResult(refund, result, admin, note);
        return toResponse(refund, true);
    }

    /** Backwards-compatible manual success endpoint (PUT /{id}/success) */
    @Transactional
    public RefundResponse markRefundSuccess(Long refundId, Account admin) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));
        if (refund.getStatus() == RefundStatus.SUCCESS) {
            return toResponse(refund, true);
        }
        if (refund.getStatus() == RefundStatus.PROCESSING) {
            finalizeRefundSuccess(refund, admin, "Admin xác nhận hoàn tiền thành công");
            return toResponse(refund, true);
        }
        return executeRefund(refundId, ExecuteRefundRequest.builder().manualMode(true).build(), admin);
    }

    // =========================================================================
    // UC13: RECONCILE / QUERY ZALOPAY REFUND STATUS (MANUAL + SCHEDULED)
    // =========================================================================

    @Transactional
    public RefundResponse queryAndReconcileRefund(Long refundId, Account admin) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));

        // Never rollback already finalized SUCCESS refund
        if (refund.getStatus() == RefundStatus.SUCCESS) {
            return toResponse(refund, true);
        }
        if (refund.getStatus() != RefundStatus.PROCESSING) {
            throw new InvalidRequestException("Chỉ có thể đối soát giao dịch hoàn tiền đang ở trạng thái Đang xử lý (PROCESSING)");
        }
        if (isPayPalRefund(refund)) {
            String ppRefundId = refund.getExternalRefundId();
            if (ppRefundId == null || ppRefundId.isBlank() || ppRefundId.startsWith("RF-")) {
                throw new InvalidRequestException("Giao dịch hoàn tiền này không có mã đối soát PayPal");
            }
            PayPalService.PayPalRefundResult ppResult = payPalService.getRefundStatus(ppRefundId);
            reconcilePayPalRefundResult(refund, ppResult, admin, "Đối soát chủ động qua PayPal");
            return toResponse(refund, true);
        }

        String mRefundId = refund.getExternalRefundId();
        if (mRefundId == null || mRefundId.isBlank() || mRefundId.startsWith("RF-")) {
            throw new InvalidRequestException("Giao dịch hoàn tiền này không có mã đối soát ZaloPay (m_refund_id)");
        }

        ZaloPayService.ZaloPayRefundResult result = zaloPayService.queryZaloPayRefundStatus(mRefundId);
        reconcileZaloPayRefundResult(refund, result, admin, "Đối soát chủ động qua ZaloPay");
        return toResponse(refund, true);
    }

    @Scheduled(fixedDelay = 300_000, initialDelay = 60_000)
    @Transactional
    public void reconcileProcessingRefunds() {
        List<Refund> processingList = refundRepository.findByStatus(RefundStatus.PROCESSING);
        if (processingList.isEmpty()) {
            return;
        }
        for (Refund refund : processingList) {
            String extId = refund.getExternalRefundId();
            if (extId == null || extId.isBlank() || extId.startsWith("RF-")) {
                continue;
            }
            try {
                if (isPayPalRefund(refund)) {
                    PayPalService.PayPalRefundResult ppResult = payPalService.getRefundStatus(extId);
                    reconcilePayPalRefundResult(refund, ppResult, null, "Đối soát tự động định kỳ");
                } else {
                    ZaloPayService.ZaloPayRefundResult result = zaloPayService.queryZaloPayRefundStatus(extId);
                    reconcileZaloPayRefundResult(refund, result, null, "Đối soát tự động định kỳ");
                }
            } catch (Exception ex) {
                log.warn("Scheduled refund query failed for refund {}: {}", refund.getId(), ex.getMessage());
            }
        }
    }

    private void reconcilePayPalRefundResult(Refund refund,
                                             PayPalService.PayPalRefundResult result,
                                             Account actor,
                                             String extraNote) {
        if (refund.getStatus() == RefundStatus.SUCCESS) {
            return;
        }
        if (result.refundId() != null && !result.refundId().isBlank()) {
            refund.setExternalRefundId(result.refundId());
        }
        if (result.rawResponse() != null) {
            refund.setProviderResponse(result.rawResponse());
        }

        if (result.success()) {
            String successNote = "PayPal xác nhận hoàn tiền thành công"
                    + (result.refundId() != null ? " (refund_id: " + result.refundId() + ")" : "")
                    + (extraNote != null && !extraNote.isBlank() ? " — " + extraNote : "");
            finalizeRefundSuccess(refund, actor, successNote);
        } else if (result.pending()) {
            refund.process();
            refundRepository.save(refund);
            recordHistory(refund, "PAYPAL_PROCESSING", RefundStatus.PROCESSING.name(), RefundStatus.PROCESSING.name(),
                    refund.getReturnProgress(),
                    "PayPal đang xử lý hoàn tiền: " + result.message(),
                    extraNote, actor);
        } else {
            String fromStatus = refund.getStatus().name();
            String failMsg = "Hoàn tiền qua PayPal thất bại: " + result.message();
            refund.markFailed(failMsg);
            refundRepository.save(refund);
            recordHistory(refund, "PAYPAL_FAILED", fromStatus, RefundStatus.FAILED.name(),
                    refund.getReturnProgress(), failMsg, extraNote, actor);

            notifyAccountSafely(getRefundOwner(refund),
                    "REFUND_GATEWAY_FAILED_" + refund.getId() + "_" + System.currentTimeMillis(),
                    "Giao dịch hoàn tiền PayPal không thành công",
                    "Giao dịch hoàn tiền cho " + getReferenceLabel(refund) + " chưa thành công. Đội ngũ quản trị sẽ kiểm tra và hỗ trợ bạn.",
                    NotificationType.REFUND_FAILED, "REFUND", refund.getId(), "/returns");
            notifyAdminsSafely(refund,
                    "REFUND_GATEWAY_FAILED_ADMIN_" + refund.getId() + "_" + System.currentTimeMillis(),
                    "Cảnh báo: Giao dịch hoàn tiền PayPal thất bại",
                    "Yêu cầu hoàn tiền #" + refund.getId() + " thất bại từ PayPal: " + result.message(),
                    NotificationType.REFUND_FAILED);
        }
    }

    private void reconcileZaloPayRefundResult(Refund refund,
                                              ZaloPayService.ZaloPayRefundResult result,
                                              Account actor,
                                              String extraNote) {
        // Strict idempotency: never downgrade or re-process a SUCCESS refund
        if (refund.getStatus() == RefundStatus.SUCCESS) {
            return;
        }
        if (result.rawResponse() != null) {
            refund.setProviderResponse(result.rawResponse());
        }

        if (result.returnCode() == 1) {
            String successNote = "ZaloPay xác nhận hoàn tiền thành công"
                    + (result.refundId() != null ? " (refund_id: " + result.refundId() + ")" : "")
                    + (extraNote != null && !extraNote.isBlank() ? " — " + extraNote : "");
            finalizeRefundSuccess(refund, actor, successNote);
        } else if (result.returnCode() == 3) {
            // Still processing at ZaloPay
            refund.process();
            refundRepository.save(refund);
            recordHistory(refund, "ZALOPAY_PROCESSING", RefundStatus.PROCESSING.name(), RefundStatus.PROCESSING.name(),
                    refund.getReturnProgress(),
                    "ZaloPay đang xử lý giao dịch hoàn tiền: " + result.returnMessage(),
                    extraNote, actor);
        } else {
            String fromStatus = refund.getStatus().name();
            String failMsg = "Hoàn tiền qua ZaloPay thất bại: " + result.returnMessage();
            refund.markFailed(failMsg);
            refundRepository.save(refund);
            recordHistory(refund, "ZALOPAY_FAILED", fromStatus, RefundStatus.FAILED.name(),
                    refund.getReturnProgress(), failMsg, extraNote, actor);

            notifyAccountSafely(getRefundOwner(refund),
                    "REFUND_GATEWAY_FAILED_" + refund.getId() + "_" + System.currentTimeMillis(),
                    "Giao dịch hoàn tiền không thành công",
                    "Giao dịch hoàn tiền cho " + getReferenceLabel(refund) + " chưa thành công. Đội ngũ quản trị sẽ kiểm tra và hỗ trợ bạn.",
                    NotificationType.REFUND_FAILED, "REFUND", refund.getId(), "/returns");
            notifyAdminsSafely(refund,
                    "REFUND_GATEWAY_FAILED_ADMIN_" + refund.getId() + "_" + System.currentTimeMillis(),
                    "Cảnh báo: Giao dịch hoàn tiền ZaloPay thất bại",
                    "Yêu cầu hoàn tiền #" + refund.getId() + " thất bại từ cổng ZaloPay: " + result.returnMessage(),
                    NotificationType.REFUND_FAILED);
        }
    }

    private void finalizeRefundSuccess(Refund refund, Account admin, String note) {
        // Strict idempotency guard: prevent double stock restoration or double notifications
        if (refund.getStatus() == RefundStatus.SUCCESS) {
            return;
        }

        String fromStatus = refund.getStatus().name();
        if (refund.getProcessedByAdmin() == null && admin != null) {
            refund.setProcessedByAdmin(admin);
        }
        if (refund.getExternalRefundId() == null || refund.getExternalRefundId().isBlank()) {
            refund.setExternalRefundId("RF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }

        refund.setRefundedAmount(refund.getAmount());
        refund.markSuccess();
        refund.setReturnProgress(ReturnProgressStep.COMPLETED);

        if (refund.getOrder() != null && "ORDER_RETURN".equals(refund.getRefundType())) {
            for (OrderItem item : refund.getOrder().getItems()) {
                Device device = item.getDevice();
                if (device != null) {
                    int currentStock = device.getStock() != null ? device.getStock() : 0;
                    device.updateInventory(currentStock + item.getQuantity());
                    deviceRepository.save(device);
                }
            }
            if (!Boolean.TRUE.equals(refund.getVoucherHandled()) && refund.getOrder().getVoucher() != null) {
                refund.getOrder().getVoucher().returnVoucher();
            }
            refund.setVoucherHandled(true);
        } else {
            refund.setVoucherHandled(true);
        }

        Refund saved = refundRepository.save(refund);

        recordHistory(saved, "REFUND_SUCCESS", fromStatus, RefundStatus.SUCCESS.name(),
                ReturnProgressStep.COMPLETED,
                note != null && !note.isBlank() ? note : "Hoàn tiền thành công " + formatMoney(saved.getRefundedAmount()),
                null, admin);

        Account owner = getRefundOwner(saved);
        notifyAccountSafely(owner,
                "REFUND_SUCCESS_" + saved.getId(),
                "Hoàn tiền thành công",
                "Khoản hoàn tiền " + formatMoney(saved.getRefundedAmount()) + " cho " + getReferenceLabel(saved) + " đã được xử lý thành công.",
                NotificationType.REFUND_SUCCESS, "REFUND", saved.getId(), "/returns");
        notifyBrandStaffSafely(saved,
                "REFUND_SUCCESS_" + saved.getId(),
                "Hoàn tiền đã hoàn tất",
                "Khoản hoàn tiền " + formatMoney(saved.getRefundedAmount()) + " cho " + getReferenceLabel(saved) + " đã được Platform Admin giải ngân thành công.",
                NotificationType.REFUND_SUCCESS);
    }

    // =========================================================================
    // HELPER METHODS
    // =========================================================================

    private BigDecimal computeMaxRefundableAmount(Order order) {
        if (order == null || order.getTotalAmount() == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal alreadyRefunded = refundRepository.findByOrderId(order.getId()).stream()
                .filter(r -> r.getStatus() == RefundStatus.SUCCESS)
                .map(r -> r.getRefundedAmount() != null ? r.getRefundedAmount() : (r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remaining = order.getTotalAmount().subtract(alreadyRefunded);
        return remaining.compareTo(BigDecimal.ZERO) > 0 ? remaining : BigDecimal.ZERO;
    }

    private BigDecimal computeMaxRefundableForRefund(Refund refund) {
        if (refund.getOrder() != null) {
            return computeMaxRefundableAmount(refund.getOrder());
        }
        if (refund.getBooking() != null && refund.getBooking().getTotalPrice() != null) {
            BigDecimal alreadyRefunded = refundRepository.findByBookingId(refund.getBooking().getId()).stream()
                    .filter(r -> r.getStatus() == RefundStatus.SUCCESS)
                    .map(r -> r.getRefundedAmount() != null ? r.getRefundedAmount() : (r.getAmount() != null ? r.getAmount() : BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal remaining = refund.getBooking().getTotalPrice().subtract(alreadyRefunded);
            return remaining.compareTo(BigDecimal.ZERO) > 0 ? remaining : BigDecimal.ZERO;
        }
        return refund.getAmount() != null ? refund.getAmount() : BigDecimal.ZERO;
    }

    private boolean isPayPalOrder(Order order) {
        return order != null && "PAYPAL".equalsIgnoreCase(order.getPaymentMethod());
    }

    private boolean isPayPalRefund(Refund refund) {
        return refund != null && isPayPalOrder(refund.getOrder());
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String formatBankSummary(Refund refund) {
        if (refund.getBankName() == null && refund.getBankAccountNumber() == null) {
            return null;
        }
        return (refund.getBankName() != null ? refund.getBankName() : "")
                + " - " + (refund.getBankAccountNumber() != null ? refund.getBankAccountNumber() : "")
                + (refund.getBankAccountHolder() != null ? " (" + refund.getBankAccountHolder() + ")" : "");
    }

    private String extractPayPalCaptureId(Refund refund) {
        if (refund.getTransaction() != null && refund.getTransaction().getProviderResponse() != null) {
            try {
                JsonNode node = objectMapper.readTree(refund.getTransaction().getProviderResponse());
                String captureId = node.path("capture_id").asText(null);
                if (captureId != null && !captureId.isBlank()) {
                    return captureId;
                }
            } catch (Exception ignored) {
                // Ignore non-JSON provider response
            }
        }
        if (refund.getOrder() != null && refund.getOrder().getPaymentTransactionId() != null
                && !refund.getOrder().getPaymentTransactionId().isBlank()) {
            return refund.getOrder().getPaymentTransactionId();
        }
        return null;
    }

    private String extractPayPalCapturedUsd(Refund refund) {
        if (refund.getTransaction() != null && refund.getTransaction().getProviderResponse() != null) {
            try {
                JsonNode node = objectMapper.readTree(refund.getTransaction().getProviderResponse());
                String usd = node.path("usd_amount").asText(null);
                if (usd != null && !usd.isBlank()) {
                    return usd;
                }
            } catch (Exception ignored) {
                // Ignore non-JSON provider response
            }
        }
        return null;
    }

    private String extractZaloPayTransId(Refund refund) {
        if (refund.getOrder() != null) {
            String txId = refund.getOrder().getPaymentTransactionId();
            if (txId != null && txId.matches("^\\d+$")) {
                return txId;
            }
        }
        if (refund.getTransaction() != null && refund.getTransaction().getProviderResponse() != null) {
            try {
                JsonNode node = objectMapper.readTree(refund.getTransaction().getProviderResponse());
                if (node.has("zp_trans_id")) {
                    String val = node.get("zp_trans_id").asText();
                    if (val != null && val.matches("^\\d+$")) {
                        return val;
                    }
                }
            } catch (Exception ignored) {
                // Ignore non-JSON provider response
            }
        }
        return null;
    }

    private void recordHistory(Refund refund,
                               String action,
                               String fromStatus,
                               String toStatus,
                               ReturnProgressStep step,
                               String note,
                               String internalNote,
                               Account actor) {
        RefundHistory history = RefundHistory.builder()
                .refund(refund)
                .action(action)
                .fromStatus(fromStatus)
                .toStatus(toStatus)
                .returnProgressStep(step != null ? step.name() : null)
                .note(note)
                .internalNote(internalNote)
                .actorName(actor != null ? actor.getUsername() : "SYSTEM")
                .actorRole(actor != null && actor.getRole() != null ? actor.getRole().name() : "SYSTEM")
                .build();
        refundHistoryRepository.save(history);
    }

    private void notifyAccountSafely(Account recipient,
                                     String eventId,
                                     String title,
                                     String message,
                                     NotificationType type,
                                     String referenceType,
                                     Long referenceId,
                                     String targetUrl) {
        if (recipient == null || recipient.getId() == null) {
            return;
        }
        try {
            notificationService.sendRealtimeNotification(
                    recipient.getId(), eventId, title, message, type, referenceType, referenceId, targetUrl);
        } catch (Exception ex) {
            log.warn("Non-fatal notification failure for account {}: {}", recipient.getId(), ex.getMessage());
        }
    }

    private void notifyBrandStaffSafely(Refund refund,
                                        String eventPrefix,
                                        String title,
                                        String message,
                                        NotificationType type) {
        try {
            Set<Long> brandIds = resolveBrandIds(refund);
            if (brandIds.isEmpty()) {
                return;
            }
            Set<Long> notifiedAccountIds = new HashSet<>();
            for (Long brandId : brandIds) {
                List<Staff> staffs = staffRepository.findApprovedByBrandIdWithAccount(brandId);
                if (staffs == null) {
                    continue;
                }
                for (Staff staff : staffs) {
                    if (staff.getAccount() != null
                            && staff.getAccount().getId() != null
                            && notifiedAccountIds.add(staff.getAccount().getId())) {
                        notifyAccountSafely(staff.getAccount(),
                                eventPrefix + "_STAFF_" + staff.getAccount().getId(),
                                title, message, type, "REFUND", refund.getId(),
                                "/staff/refunds?refundId=" + refund.getId());
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Non-fatal staff notification failure for refund {}: {}", refund.getId(), ex.getMessage());
        }
    }

    private Set<Long> resolveBrandIds(Refund r) {
        Set<Long> brandIds = new LinkedHashSet<>();
        if (r.getOrder() != null && r.getOrder().getItems() != null) {
            for (OrderItem item : r.getOrder().getItems()) {
                if (item.getDevice() != null
                        && item.getDevice().getBrand() != null
                        && item.getDevice().getBrand().getId() != null) {
                    brandIds.add(item.getDevice().getBrand().getId());
                }
            }
        } else if (r.getBooking() != null
                && r.getBooking().getDevice() != null
                && r.getBooking().getDevice().getBrand() != null
                && r.getBooking().getDevice().getBrand().getId() != null) {
            brandIds.add(r.getBooking().getDevice().getBrand().getId());
        }
        return brandIds;
    }

    private void notifyAdminsSafely(Refund refund,
                                    String eventPrefix,
                                    String title,
                                    String message,
                                    NotificationType type) {
        try {
            List<Account> admins = accountRepository.findByRoleAndStatus(Role.ADMIN, AccountStatus.ACTIVE);
            if (admins == null) {
                return;
            }
            for (Account admin : admins) {
                notifyAccountSafely(admin,
                        eventPrefix + "_ADMIN_" + admin.getId(),
                        title, message, type, "REFUND", refund.getId(),
                        "/admin/refunds?refundId=" + refund.getId());
            }
        } catch (Exception ex) {
            log.warn("Non-fatal admin notification failure for refund {}: {}", refund.getId(), ex.getMessage());
        }
    }

    private Brand resolveBrand(Refund r) {
        if (r.getOrder() != null && r.getOrder().getItems() != null) {
            return r.getOrder().getItems().stream()
                    .filter(i -> i.getDevice() != null && i.getDevice().getBrand() != null)
                    .map(i -> i.getDevice().getBrand())
                    .findFirst()
                    .orElse(null);
        }
        if (r.getBooking() != null && r.getBooking().getDevice() != null) {
            return r.getBooking().getDevice().getBrand();
        }
        return null;
    }

    private void verifyStaffCanManageRefund(Refund refund) {
        if (refund.getOrder() != null) {
            staffBrandAccessService.requireManageableOrderForMutation(refund.getOrder());
        } else if (refund.getBooking() != null) {
            staffBrandAccessService.requireManageableBooking(refund.getBooking());
        } else {
            throw new UnauthorizedException("Refund has no associated order or booking");
        }
    }

    private boolean belongsToBrand(Refund refund, Long brandId) {
        if (refund.getOrder() != null && refund.getOrder().getItems() != null) {
            boolean matchesOrder = refund.getOrder().getItems().stream()
                    .anyMatch(item -> item.getDevice() != null
                            && item.getDevice().getBrand() != null
                            && brandId.equals(item.getDevice().getBrand().getId()));
            if (matchesOrder) return true;
        }
        if (refund.getBooking() != null && refund.getBooking().getDevice() != null
                && refund.getBooking().getDevice().getBrand() != null) {
            return brandId.equals(refund.getBooking().getDevice().getBrand().getId());
        }
        return false;
    }

    private Account getCurrentAccount() {
        Long currentUserId = SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new UnauthorizedException("Authentication required"));
        return accountRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
    }

    private Account getRefundOwner(Refund r) {
        if (r.getOrder() != null) {
            return r.getOrder().getAccount();
        }
        if (r.getBooking() != null) {
            return r.getBooking().getAccount();
        }
        return null;
    }

    private String getReferenceLabel(Refund r) {
        if (r.getOrder() != null) {
            return "đơn hàng " + r.getOrder().getOrderCode();
        }
        if (r.getBooking() != null) {
            return "lịch hẹn " + r.getBooking().getBookingCode();
        }
        return "yêu cầu #" + r.getId();
    }

    private String formatMoney(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        return amount != null ? nf.format(amount) + "đ" : "0đ";
    }

    private RefundEvidenceResponse toEvidenceResponse(RefundEvidence ev) {
        return RefundEvidenceResponse.builder()
                .id(ev.getId())
                .url(ev.getUrl())
                .fileName(ev.getFileName())
                .contentType(ev.getContentType())
                .fileSize(ev.getFileSize())
                .isDraft(ev.getIsDraft())
                .createdAt(ev.getCreatedAt())
                .build();
    }

    private RefundHistoryResponse toHistoryResponse(RefundHistory h, boolean includeInternal) {
        return RefundHistoryResponse.builder()
                .id(h.getId())
                .action(h.getAction())
                .fromStatus(h.getFromStatus())
                .toStatus(h.getToStatus())
                .returnProgressStep(h.getReturnProgressStep())
                .note(h.getNote())
                .internalNote(includeInternal ? h.getInternalNote() : null)
                .actorName(h.getActorName())
                .actorRole(h.getActorRole())
                .createdAt(h.getCreatedAt())
                .build();
    }

    private RefundResponse toResponse(Refund r, boolean includeInternal) {
        Account owner = getRefundOwner(r);
        String customerName = null;
        if (owner != null) {
            customerName = clientRepository.findByAccount(owner)
                    .map(Client::getFullName)
                    .filter(name -> name != null && !name.isBlank())
                    .orElse(owner.getUsername());
        }

        Brand brand = null;
        String itemSummary = null;
        String paymentMethod = null;
        String paymentTransactionId = null;

        if (r.getOrder() != null) {
            Order order = r.getOrder();
            paymentMethod = order.getPaymentMethod();
            paymentTransactionId = order.getPaymentTransactionId();
            if (order.getItems() != null && !order.getItems().isEmpty()) {
                itemSummary = order.getItems().stream()
                        .map(i -> (i.getDevice() != null ? i.getDevice().getName() : "Sản phẩm") + " x" + i.getQuantity())
                        .collect(Collectors.joining(", "));
                brand = order.getItems().stream()
                        .filter(i -> i.getDevice() != null && i.getDevice().getBrand() != null)
                        .map(i -> i.getDevice().getBrand())
                        .findFirst()
                        .orElse(null);
            }
        } else if (r.getBooking() != null) {
            Booking booking = r.getBooking();
            if (booking.getDevice() != null) {
                itemSummary = booking.getDevice().getName();
                brand = booking.getDevice().getBrand();
            }
        }

        if (paymentTransactionId == null && r.getTransaction() != null) {
            paymentTransactionId = r.getTransaction().getExternalTransactionId();
        }
        if (paymentMethod == null && r.getTransaction() != null && r.getTransaction().getPaymentMethod() != null) {
            paymentMethod = r.getTransaction().getPaymentMethod().name();
        }

        List<RefundEvidenceResponse> evidences = refundEvidenceRepository
                .findByRefundIdOrderByCreatedAtAsc(r.getId()).stream()
                .map(this::toEvidenceResponse)
                .toList();
        List<RefundHistoryResponse> histories = refundHistoryRepository
                .findByRefundIdOrderByCreatedAtAsc(r.getId()).stream()
                .map(h -> toHistoryResponse(h, includeInternal))
                .toList();

        return RefundResponse.builder()
                .id(r.getId())
                .refundType(r.getRefundType())
                .orderId(r.getOrder() != null ? r.getOrder().getId() : null)
                .orderCode(r.getOrder() != null ? r.getOrder().getOrderCode() : null)
                .orderStatus(r.getOrder() != null ? r.getOrder().getStatus() : null)
                .paymentStatus(r.getOrder() != null ? r.getOrder().getPaymentStatus() : null)
                .bookingId(r.getBooking() != null ? r.getBooking().getId() : null)
                .bookingCode(r.getBooking() != null ? r.getBooking().getBookingCode() : null)
                .amount(r.getAmount())
                .refundedAmount(r.getRefundedAmount())
                .maxRefundableAmount(computeMaxRefundableForRefund(r))
                .reasonCode(r.getReasonCode())
                .reasonDetail(r.getReasonDetail())
                .status(r.getStatus())
                .returnProgress(r.getReturnProgress())
                .reviewInstruction(r.getReviewInstruction())
                .internalNote(includeInternal ? r.getInternalNote() : null)
                .policyApplied(r.getPolicyApplied())
                .externalRefundId(r.getExternalRefundId())
                .requestedAt(r.getRequestedAt())
                .processedAt(r.getProcessedAt())
                .accountId(owner != null ? owner.getId() : null)
                .customerName(customerName)
                .customerEmail(owner != null ? owner.getEmail() : null)
                .brandId(brand != null ? brand.getId() : null)
                .brandName(brand != null ? brand.getName() : null)
                .itemSummary(itemSummary)
                .paymentMethod(paymentMethod)
                .paymentTransactionId(paymentTransactionId)
                .bankName(r.getBankName())
                .bankAccountNumber(r.getBankAccountNumber())
                .bankAccountHolder(r.getBankAccountHolder())
                .processedByAdminName(r.getProcessedByAdmin() != null ? r.getProcessedByAdmin().getUsername() : null)
                .evidences(evidences)
                .histories(histories)
                .build();
    }
}
