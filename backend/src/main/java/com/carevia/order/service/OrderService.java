package com.carevia.order.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.carevia.shared.constant.BehaviorType;
import com.carevia.shared.constant.NotificationType;
import com.carevia.shared.constant.OrderStatus;
import com.carevia.shared.constant.PaymentStatus;
import com.carevia.shared.dto.PageResponse;
import com.carevia.order.dto.CreateOrderRequest;
import com.carevia.order.dto.OrderResponse;
import com.carevia.shared.exception.InvalidRequestException;
import com.carevia.shared.exception.ResourceNotFoundException;
import com.carevia.refund.service.RefundService;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import com.carevia.cart.entity.Cart;
import com.carevia.cart.repository.CartRepository;
import com.carevia.device.entity.Device;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.notification.service.NotificationService;
import com.carevia.order.entity.Order;
import com.carevia.order.entity.OrderItem;
import com.carevia.order.repository.OrderRepository;
import com.carevia.payment.entity.PaymentTransaction;
import com.carevia.payment.repository.PaymentTransactionRepository;
import com.carevia.refund.entity.Refund;
import com.carevia.refund.repository.RefundRepository;
import com.carevia.user.entity.Account;
import com.carevia.user.entity.Client;
import com.carevia.user.entity.Staff;
import com.carevia.user.entity.UserBehavior;
import com.carevia.user.repository.AccountRepository;
import com.carevia.user.repository.ClientRepository;
import com.carevia.user.repository.StaffRepository;
import com.carevia.user.repository.UserBehaviorRepository;
import com.carevia.user.service.StaffBrandAccessService;
import com.carevia.voucher.entity.Voucher;
import com.carevia.voucher.repository.VoucherRepository;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    public static final long PAYMENT_TIMEOUT_HOURS = 24;
    public static final long PAID_SHIPPING_TIMEOUT_DAYS = 7;
    public static final long SHIPPING_AUTO_COMPLETE_DAYS = 7;

    private final OrderRepository orderRepository;
    private final DeviceRepository deviceRepository;
    private final AccountRepository accountRepository;
    private final VoucherRepository voucherRepository;
    private final CartRepository cartRepository;
    private final ClientRepository clientRepository;
    private final UserBehaviorRepository userBehaviorRepository;
    private final NotificationService notificationService;
    private final RefundService refundService;
    private final RefundRepository refundRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final StaffBrandAccessService staffBrandAccessService;
    private final StaffRepository staffRepository;

    public OrderService(OrderRepository orderRepository, DeviceRepository deviceRepository,
            AccountRepository accountRepository, VoucherRepository voucherRepository,
            CartRepository cartRepository, ClientRepository clientRepository,
            UserBehaviorRepository userBehaviorRepository,
            NotificationService notificationService, RefundService refundService,
            RefundRepository refundRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            StaffBrandAccessService staffBrandAccessService,
            StaffRepository staffRepository) {
        this.orderRepository = orderRepository;
        this.deviceRepository = deviceRepository;
        this.accountRepository = accountRepository;
        this.voucherRepository = voucherRepository;
        this.cartRepository = cartRepository;
        this.clientRepository = clientRepository;
        this.userBehaviorRepository = userBehaviorRepository;
        this.notificationService = notificationService;
        this.refundService = refundService;
        this.refundRepository = refundRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.staffBrandAccessService = staffBrandAccessService;
        this.staffRepository = staffRepository;
    }

    @Transactional
    public OrderResponse createOrder(Long accountId, CreateOrderRequest request) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        Order order = Order.builder()
                .orderCode("ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .account(account)
                .shippingAddress(request.getShippingAddress())
                .shippingCity(request.getShippingCity())
                .shippingCountry(request.getShippingCountry())
                .shippingPostalCode(request.getShippingPostalCode())
                .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "STRIPE")
                .customerNote(request.getCustomerNote())
                .items(new ArrayList<>())
                .build();

        for (CreateOrderRequest.OrderItemRequest itemReq : request.getItems()) {
            Device device = deviceRepository.findById(itemReq.getDeviceId())
                    .orElseThrow(() -> new ResourceNotFoundException("Device not found: " + itemReq.getDeviceId()));

            // ... kiểm tra kho (stock) giữ nguyên ...

            OrderItem orderItem = OrderItem.builder()
                    .device(device)
                    .quantity(itemReq.getQuantity())
                    .unitPrice(device.getPrice())
                    // Đổi .subtotal thành .totalPrice
                    .totalPrice(device.getPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity())))
                    .build();
            order.addItem(orderItem);

            // FIX LỖI TẠI ĐÂY:
            userBehaviorRepository.save(UserBehavior.builder()
                    .account(account)
                    .targetType("DEVICE") // Xác định loại đối tượng là thiết bị
                    .targetId(device.getId()) // Lưu ID thiết bị
                    .actionType("PURCHASE") // Sử dụng actionType thay vì behaviorType
                    .build());
        }

        order.calculateTotals();

        // Apply voucher
        if (request.getVoucherCode() != null && !request.getVoucherCode().isBlank()) {
            Voucher voucher = voucherRepository.findByCode(request.getVoucherCode())
                    .orElseThrow(() -> new ResourceNotFoundException("Voucher not found"));
            if (!voucher.isValid()) {
                throw new InvalidRequestException("Voucher is not valid");
            }
            BigDecimal discount = voucher.calculateDiscount(order.getSubtotal());
            order.setDiscountAmount(discount);
            order.setVoucher(voucher);
            order.setTotalAmount(order.getSubtotal().subtract(discount).add(order.getShippingFee()));
        }

        order = orderRepository.save(order);
        notificationService.createOrderNotification(account, order, "ORDER_CREATED");
        return toResponse(order);
    }

    @Transactional
    public OrderResponse createOrderFromCart(Long accountId, CreateOrderRequest request) {
        Cart cart = cartRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Cart not found"));

        if (cart.getItems().isEmpty()) {
            throw new InvalidRequestException("Cart is empty");
        }

        // Convert cart items to order items
        List<CreateOrderRequest.OrderItemRequest> items = cart.getItems().stream()
                .map(ci -> {
                    CreateOrderRequest.OrderItemRequest item = new CreateOrderRequest.OrderItemRequest();
                    item.setDeviceId(ci.getDevice().getId());
                    item.setQuantity(ci.getQuantity());
                    return item;
                }).collect(Collectors.toList());

        request.setItems(items);
        OrderResponse response = createOrder(accountId, request);

        // Clear cart after order
        cart.clear();
        cartRepository.save(cart);

        return response;
    }

    @Transactional
    @Scheduled(fixedDelay = 900_000, initialDelay = 5_000)
    public void processOrderLifecyclePolicies() {
        expireOverduePendingOrders();
        cancelOverdueUnshippedPaidOrders();
        autoCompleteOverdueShippingOrders();
    }

    @Transactional
    public int expireOverduePendingOrders() {
        Instant cutoff = Instant.now().minus(Duration.ofHours(PAYMENT_TIMEOUT_HOURS));
        List<Order> overdueOrders = orderRepository.findByStatusAndCreatedAtBefore(OrderStatus.PENDING_PAYMENT, cutoff);
        for (Order order : overdueOrders) {
            order.expireUnpaid();
            orderRepository.save(order);
            List<PaymentTransaction> txs = paymentTransactionRepository.findByOrderId(order.getId());
            for (PaymentTransaction tx : txs) {
                if (tx.getStatus() == PaymentStatus.INITIATED) {
                    tx.timeout();
                    paymentTransactionRepository.save(tx);
                }
            }
            notificationService.createSystemNotification(
                    order.getAccount(),
                    "Đơn hàng hết hạn thanh toán",
                    "Đơn hàng " + order.getOrderCode() + " đã tự động hủy do quá thời hạn thanh toán 24 giờ."
            );
        }
        return overdueOrders.size();
    }

    @Transactional
    public int cancelOverdueUnshippedPaidOrders() {
        Instant cutoff = Instant.now().minus(Duration.ofDays(PAID_SHIPPING_TIMEOUT_DAYS));
        List<Order> overduePaidOrders = orderRepository.findOverduePaidOrders(cutoff);
        for (Order order : overduePaidOrders) {
            if (order.getStatus() != OrderStatus.PAID) {
                continue;
            }
            order.expireUnshipped(PAID_SHIPPING_TIMEOUT_DAYS);
            restoreInventoryForCancelledPaidOrder(order);
            Order saved = orderRepository.save(order);
            refundService.createOrderCancelRefund(saved);

            notifyAccountSafely(
                    saved.getAccount(),
                    "ORDER_AUTO_CANCEL_UNSHIPPED_" + saved.getId() + "_CLIENT",
                    "Đơn hàng tự động hủy & tạo hoàn tiền",
                    "Đơn hàng " + saved.getOrderCode() + " đã tự động hủy và tạo yêu cầu hoàn tiền do cửa hàng không xử lý giao hàng trong " + PAID_SHIPPING_TIMEOUT_DAYS + " ngày.",
                    NotificationType.ORDER_CANCELLED,
                    "ORDER",
                    saved.getId(),
                    "/client/account?tab=orders"
            );
            notifyBrandStaffForOrder(
                    saved,
                    "ORDER_AUTO_CANCEL_UNSHIPPED_" + saved.getId(),
                    "Đơn hàng quá hạn xử lý bị tự động hủy",
                    "Đơn hàng " + saved.getOrderCode() + " đã tự động hủy và tạo yêu cầu hoàn tiền do quá " + PAID_SHIPPING_TIMEOUT_DAYS + " ngày chưa chuyển trạng thái vận chuyển.",
                    NotificationType.ORDER_CANCELLED
            );
        }
        return overduePaidOrders.size();
    }

    @Transactional
    public int autoCompleteOverdueShippingOrders() {
        Instant now = Instant.now();
        Instant cutoff = now.minus(Duration.ofDays(SHIPPING_AUTO_COMPLETE_DAYS));
        List<Order> overdueShippingOrders = orderRepository.findOverdueShippingOrders(cutoff);
        int completedCount = 0;
        for (Order order : overdueShippingOrders) {
            if (order.getStatus() != OrderStatus.PROCESSING && order.getStatus() != OrderStatus.SHIPPING) {
                continue;
            }
            Instant shippingRef = order.getShippedAt() != null
                    ? order.getShippedAt()
                    : (order.getUpdatedAt() != null ? order.getUpdatedAt() : order.getCreatedAt());
            Instant completedAt = shippingRef != null
                    ? shippingRef.plus(Duration.ofDays(SHIPPING_AUTO_COMPLETE_DAYS))
                    : now;
            if (completedAt.isAfter(now)) {
                completedAt = now;
            }
            order.complete(completedAt);
            Order saved = orderRepository.save(order);
            completedCount++;

            notifyAccountSafely(
                    saved.getAccount(),
                    "ORDER_AUTO_COMPLETED_" + saved.getId() + "_CLIENT",
                    "Đơn hàng đã tự động hoàn thành",
                    "Đơn hàng " + saved.getOrderCode() + " đã tự động hoàn thành sau " + SHIPPING_AUTO_COMPLETE_DAYS + " ngày vận chuyển. Bạn có 7 ngày để yêu cầu trả hàng nếu cần.",
                    NotificationType.ORDER_COMPLETED,
                    "ORDER",
                    saved.getId(),
                    "/client/account?tab=orders"
            );
            notifyBrandStaffForOrder(
                    saved,
                    "ORDER_AUTO_COMPLETED_" + saved.getId(),
                    "Đơn hàng tự động hoàn tất",
                    "Đơn hàng " + saved.getOrderCode() + " đã tự động chuyển sang Hoàn thành sau " + SHIPPING_AUTO_COMPLETE_DAYS + " ngày vận chuyển.",
                    NotificationType.ORDER_COMPLETED
            );
        }
        return completedCount;
    }

    @Transactional
    public PageResponse<OrderResponse> getOrdersByAccount(Long accountId, Pageable pageable) {
        processOrderLifecyclePolicies();
        Pageable effectivePageable;
        if (pageable == null) {
            effectivePageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"));
        } else if (pageable.isPaged() && pageable.getSort().isUnsorted()) {
            effectivePageable = PageRequest.of(
                    pageable.getPageNumber(),
                    pageable.getPageSize(),
                    Sort.by(Sort.Direction.DESC, "createdAt"));
        } else {
            effectivePageable = pageable;
        }
        Page<Order> page = orderRepository.findByAccountId(accountId, effectivePageable);
        return toPageResponse(page);
    }

    @Transactional
    public OrderResponse getOrderById(Long id) {
        processOrderLifecyclePolicies();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toAuthorizedResponse(order);
    }

    @Transactional
    public OrderResponse getOrderByCode(String code) {
        processOrderLifecyclePolicies();
        Order order = orderRepository.findByOrderCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        return toAuthorizedResponse(order);
    }

    // Staff operations
    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        staffBrandAccessService.requireManageableOrderForMutation(order);

        switch (status.toUpperCase()) {
            case "PAID" -> {
                order.markPaid("TXN-" + UUID.randomUUID().toString().substring(0, 8));
                // Update device stock
                for (OrderItem item : order.getItems()) {
                    item.getDevice().incrementSold(item.getQuantity());
                    deviceRepository.save(item.getDevice());
                }
                notificationService.createOrderNotification(order.getAccount(), order, "ORDER_PAID");
            }
            case "PROCESSING" -> {
                order.process();
                notificationService.createOrderNotification(order.getAccount(), order, "ORDER_PROCESSING");
            }
            case "SHIPPING" -> {
                // Nếu trong Class Order của bạn có hàm order.ship() hoặc tương tự thì gọi ở đây
                // Ví dụ: order.setStatus(OrderStatus.SHIPPING);
                notificationService.createOrderNotification(order.getAccount(), order, "ORDER_SHIPPING");
            }
            case "COMPLETED" -> {
                order.complete();
                notificationService.createOrderNotification(order.getAccount(), order, "ORDER_COMPLETED");
            }
            case "CANCELLED" -> {
                order.cancel("Hủy bởi nhân viên");
                restoreInventoryForCancelledPaidOrder(order);
                Order savedCancelled = orderRepository.save(order);
                refundService.createOrderCancelRefund(savedCancelled);
                notificationService.createOrderNotification(savedCancelled.getAccount(), savedCancelled, "ORDER_CANCELLED");
                return toResponse(savedCancelled);
            }
            case "FAILED" -> order.failPayment();
            default -> throw new InvalidRequestException("Invalid status: " + status);
        }

        return toResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse cancelOrderByUser(Long orderId, Long accountId, String reason) {
        return cancelOrderByUser(orderId, accountId, reason, null, null, null);
    }

    @Transactional
    public OrderResponse cancelOrderByUser(Long orderId,
                                           Long accountId,
                                           String reason,
                                           String bankName,
                                           String bankAccountNumber,
                                           String bankAccountHolder) {
        return cancelOrderByUser(orderId, accountId, reason, bankName, bankAccountNumber, bankAccountHolder, null);
    }

    @Transactional
    public OrderResponse cancelOrderByUser(Long orderId,
                                           Long accountId,
                                           String reason,
                                           String bankName,
                                           String bankAccountNumber,
                                           String bankAccountHolder,
                                           List<Long> evidenceIds) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getAccount().getId().equals(accountId)) {
            throw new InvalidRequestException("Cannot cancel another user's order");
        }
        // Precondition check is inside order.cancel(reason) — throws
        // InvalidStatusException if not allowed
        order.cancel(reason);
        restoreInventoryForCancelledPaidOrder(order);
        Order saved = orderRepository.save(order);
        // Auto-create refund if order was paid
        refundService.createOrderCancelRefund(saved, bankName, bankAccountNumber, bankAccountHolder, evidenceIds);
        notificationService.createOrderNotification(saved.getAccount(), saved, "ORDER_CANCELLED");
        return toResponse(saved);
    }

    @Transactional
    public OrderResponse confirmOrderReceivedByUser(Long orderId, Long accountId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getAccount().getId().equals(accountId)) {
            throw new InvalidRequestException("Cannot confirm another user's order");
        }
        if (order.getStatus() != OrderStatus.PROCESSING && order.getStatus() != OrderStatus.SHIPPING) {
            throw new InvalidRequestException("Chỉ có thể xác nhận đã nhận hàng khi đơn đang vận chuyển");
        }
        order.complete();
        Order saved = orderRepository.save(order);
        notificationService.createOrderNotification(saved.getAccount(), saved, "ORDER_COMPLETED");
        notifyBrandStaffForOrder(
                saved,
                "ORDER_CLIENT_CONFIRMED_" + saved.getId(),
                "Khách hàng đã xác nhận nhận hàng",
                "Khách hàng đã xác nhận nhận đơn hàng " + saved.getOrderCode() + ". Đơn hàng đã hoàn tất.",
                NotificationType.ORDER_COMPLETED
        );
        return toResponse(saved);
    }

    private void notifyAccountSafely(
            Account account,
            String eventId,
            String title,
            String message,
            NotificationType type,
            String referenceType,
            Long referenceId,
            String targetUrl) {
        if (account == null || account.getId() == null) {
            return;
        }
        try {
            notificationService.sendRealtimeNotification(
                    account.getId(),
                    eventId,
                    title,
                    message,
                    type,
                    referenceType,
                    referenceId,
                    targetUrl
            );
        } catch (Exception ex) {
            log.warn("Non-fatal notification failure for account {} (event {}): {}", account.getId(), eventId, ex.getMessage());
        }
    }

    private void notifyBrandStaffForOrder(
            Order order,
            String eventPrefix,
            String title,
            String message,
            NotificationType type) {
        try {
            Set<Long> brandIds = new HashSet<>();
            if (order.getItems() != null) {
                for (OrderItem item : order.getItems()) {
                    if (item.getDevice() != null
                            && item.getDevice().getBrand() != null
                            && item.getDevice().getBrand().getId() != null) {
                        brandIds.add(item.getDevice().getBrand().getId());
                    }
                }
            }
            for (Long brandId : brandIds) {
                List<Staff> staffs = staffRepository.findApprovedByBrandIdWithAccount(brandId);
                if (staffs == null) {
                    continue;
                }
                for (Staff staff : staffs) {
                    if (staff.getAccount() != null && staff.getAccount().getId() != null) {
                        notifyAccountSafely(
                                staff.getAccount(),
                                eventPrefix + "_STAFF_" + staff.getAccount().getId(),
                                title,
                                message,
                                type,
                                "ORDER",
                                order.getId(),
                                "/staff/orders/" + order.getId()
                        );
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Non-fatal staff notification failure for order {}: {}", order.getId(), ex.getMessage());
        }
    }

    private void restoreInventoryForCancelledPaidOrder(Order order) {
        if (order.getPaymentStatus() != PaymentStatus.SUCCESS) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            if (item.getDevice() != null) {
                item.getDevice().revertSold(item.getQuantity());
                deviceRepository.save(item.getDevice());
            }
        }
    }

    @Transactional
    public void deleteOrder(Long orderId, Long accountId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getAccount().getId().equals(accountId)) {
            throw new InvalidRequestException("Cannot delete another user's order");
        }
        orderRepository.delete(order);
    }

    @Transactional
    public PageResponse<OrderResponse> getAllOrders(Pageable pageable) {
        processOrderLifecyclePolicies();
        Long scopedBrandId = staffBrandAccessService.getScopedBrandIdOrNull();
        Page<Order> page = orderRepository.findAll((root, query, cb) -> {
            query.distinct(true);
            if (scopedBrandId == null) {
                return cb.conjunction();
            }
            return cb.equal(root.join("items").join("device").get("brand").get("id"), scopedBrandId);
        }, pageable);
        return toPageResponse(page, scopedBrandId);
    }

    @Transactional
    public void confirmOnlinePayment(Long orderId, String paymentMethod, String transactionId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (order.getStatus() == com.carevia.shared.constant.OrderStatus.PENDING_PAYMENT) {
            if (paymentMethod != null && !paymentMethod.isBlank()) {
                order.setPaymentMethod(paymentMethod);
            }
            order.markPaid(transactionId);
            for (OrderItem item : order.getItems()) {
                item.getDevice().incrementSold(item.getQuantity());
                deviceRepository.save(item.getDevice());
            }
            orderRepository.save(order);
            notificationService.createOrderNotification(order.getAccount(), order, "ORDER_PAID");
        }
    }

    @Transactional
    public void confirmZaloPayPayment(Long orderId, String zpTransId) {
        confirmOnlinePayment(orderId, "ZALOPAY", zpTransId);
    }

    private OrderResponse toResponse(Order o) {
        return toResponse(o, null);
    }

    private OrderResponse toResponse(Order o, Long scopedBrandId) {
        List<OrderItem> visibleItems = scopedBrandId == null
                ? o.getItems()
                : o.getItems().stream()
                        .filter(item -> item.getDevice() != null
                                && item.getDevice().getBrand() != null
                                && scopedBrandId.equals(item.getDevice().getBrand().getId()))
                        .toList();

        BigDecimal scopedSubtotal = visibleItems.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Client client = clientRepository.findByAccount(o.getAccount()).orElse(null);
        String customerName = client != null && client.getFullName() != null && !client.getFullName().isBlank()
                ? client.getFullName()
                : o.getReceiverName();
        String customerPhone = client != null && client.getPhone() != null && !client.getPhone().isBlank()
                ? client.getPhone()
                : o.getReceiverPhone();

        Instant effectivePaidAt = o.getPaidAt() != null
                ? o.getPaidAt()
                : (o.getStatus() == OrderStatus.PAID
                        ? (o.getUpdatedAt() != null ? o.getUpdatedAt() : o.getCreatedAt())
                        : null);
        Instant effectiveShippedAt = o.getShippedAt() != null
                ? o.getShippedAt()
                : ((o.getStatus() == OrderStatus.PROCESSING || o.getStatus() == OrderStatus.SHIPPING)
                        ? (o.getUpdatedAt() != null ? o.getUpdatedAt() : o.getCreatedAt())
                        : null);
        Instant effectiveCompletedAt = o.getCompletedAt() != null
                ? o.getCompletedAt()
                : (o.getStatus() == OrderStatus.COMPLETED ? o.getUpdatedAt() : null);
        Instant shippingDeadlineAt = (o.getStatus() == OrderStatus.PAID && effectivePaidAt != null)
                ? effectivePaidAt.plus(Duration.ofDays(PAID_SHIPPING_TIMEOUT_DAYS))
                : null;
        Instant autoCompleteAt = ((o.getStatus() == OrderStatus.PROCESSING || o.getStatus() == OrderStatus.SHIPPING)
                && effectiveShippedAt != null)
                        ? effectiveShippedAt.plus(Duration.ofDays(SHIPPING_AUTO_COMPLETE_DAYS))
                        : null;

        return OrderResponse.builder()
                .id(o.getId())
                .orderCode(o.getOrderCode())
                .accountId(o.getAccount().getId())
                .customerName(customerName)
                .customerPhone(customerPhone)
                .items(visibleItems.stream().map(i -> OrderResponse.OrderItemInfo.builder()
                        .id(i.getId())
                        .deviceId(i.getDevice().getId())
                        .deviceName(i.getDevice().getName())
                        .deviceImage(i.getDevice().getImage())
                        .quantity(i.getQuantity())
                        .unitPrice(i.getUnitPrice())
                        .subtotal(i.getSubtotal())
                        .build()).collect(Collectors.toList()))
                .subtotal(scopedBrandId == null ? o.getSubtotal() : scopedSubtotal)
                .discountAmount(scopedBrandId == null ? o.getDiscountAmount() : BigDecimal.ZERO)
                .shippingFee(scopedBrandId == null ? o.getShippingFee() : BigDecimal.ZERO)
                .taxAmount(scopedBrandId == null ? o.getTaxAmount() : BigDecimal.ZERO)
                .totalAmount(scopedBrandId == null ? o.getTotalAmount() : scopedSubtotal)
                .status(o.getStatus())
                .paymentStatus(o.getPaymentStatus())
                .paymentMethod(o.getPaymentMethod())
                .paymentTransactionId(o.getPaymentTransactionId())
                .voucherCode(o.getVoucher() != null ? o.getVoucher().getCode() : null)
                .shippingAddress(o.getShippingAddress())
                .shippingCity(o.getShippingCity())
                .shippingCountry(o.getShippingCountry())
                .shippingPostalCode(o.getShippingPostalCode())
                .customerNote(o.getCustomerNote())
                .cancelReason(o.getCancelReason())
                .refundStatus(refundRepository.findTopByOrderIdOrderByRequestedAtDesc(o.getId())
                        .map(Refund::getStatus).orElse(null))
                .paidAt(effectivePaidAt)
                .shippedAt(effectiveShippedAt)
                .completedAt(effectiveCompletedAt)
                .shippingDeadlineAt(shippingDeadlineAt)
                .autoCompleteAt(autoCompleteAt)
                .createdAt(o.getCreatedAt())
                .updatedAt(o.getUpdatedAt())
                .build();
    }

    private PageResponse<OrderResponse> toPageResponse(Page<Order> page) {
        return toPageResponse(page, null);
    }

    private PageResponse<OrderResponse> toPageResponse(Page<Order> page, Long scopedBrandId) {
        return PageResponse.<OrderResponse>builder()
                .items(page.getContent().stream().map(order -> toResponse(order, scopedBrandId))
                        .collect(Collectors.toList()))
                .page(page.getNumber())
                .size(page.getSize())
                .totalItems(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .hasNext(page.hasNext())
                .hasPrevious(page.hasPrevious())
                .build();
    }

    private OrderResponse toAuthorizedResponse(Order order) {
        Long currentUserId = com.carevia.shared.util.SecurityUtils.getCurrentUserId()
                .orElseThrow(() -> new ResourceNotFoundException("User not authenticated"));
        Account currentAccount = accountRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        if (currentAccount.isAdmin()) {
            return toResponse(order);
        }

        if (currentAccount.isStaff()) {
            if (!staffBrandAccessService.canViewOrder(order)) {
                throw new InvalidRequestException("You can only view orders containing your own brand devices");
            }
            return toResponse(order, staffBrandAccessService.requireCurrentStaffBrand().getId());
        }

        if (!order.getAccount().getId().equals(currentAccount.getId())) {
            throw new InvalidRequestException("Cannot view another user's order");
        }

        return toResponse(order);
    }
}
