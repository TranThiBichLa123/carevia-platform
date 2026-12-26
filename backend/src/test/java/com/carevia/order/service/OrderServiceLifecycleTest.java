package com.carevia.order.service;

import com.carevia.user.entity.Account;
import com.carevia.device.entity.Brand;
import com.carevia.device.entity.Device;
import com.carevia.order.entity.Order;
import com.carevia.order.entity.OrderItem;
import com.carevia.user.entity.Staff;
import com.carevia.voucher.entity.Voucher;
import com.carevia.user.repository.AccountRepository;
import com.carevia.cart.repository.CartRepository;
import com.carevia.user.repository.ClientRepository;
import com.carevia.device.repository.DeviceRepository;
import com.carevia.order.repository.OrderRepository;
import com.carevia.payment.repository.PaymentTransactionRepository;
import com.carevia.refund.repository.RefundRepository;
import com.carevia.user.repository.StaffRepository;
import com.carevia.user.repository.UserBehaviorRepository;
import com.carevia.voucher.repository.VoucherRepository;
import com.carevia.shared.constant.NotificationType;
import com.carevia.shared.constant.OrderStatus;
import com.carevia.shared.constant.PaymentStatus;
import com.carevia.order.dto.OrderResponse;
import com.carevia.shared.exception.InvalidRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import com.carevia.notification.service.NotificationService;
import com.carevia.refund.service.RefundService;
import com.carevia.user.service.StaffBrandAccessService;

@ExtendWith(MockitoExtension.class)
class OrderServiceLifecycleTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private DeviceRepository deviceRepository;
    @Mock
    private AccountRepository accountRepository;
    @Mock
    private VoucherRepository voucherRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private ClientRepository clientRepository;
    @Mock
    private UserBehaviorRepository userBehaviorRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private RefundService refundService;
    @Mock
    private RefundRepository refundRepository;
    @Mock
    private PaymentTransactionRepository paymentTransactionRepository;
    @Mock
    private StaffBrandAccessService staffBrandAccessService;
    @Mock
    private StaffRepository staffRepository;

    @InjectMocks
    private OrderService orderService;

    private Order buildOrder(Long orderId, Long ownerId, Long staffAccountId, OrderStatus status) {
        Account owner = new Account();
        owner.setId(ownerId);

        Account staffAccount = new Account();
        staffAccount.setId(staffAccountId);

        Brand brand = new Brand();
        brand.setId(10L);

        Staff staff = new Staff();
        staff.setId(20L);
        staff.setAccount(staffAccount);
        staff.setBrand(brand);

        Device device = mock(Device.class);
        when(device.getBrand()).thenReturn(brand);

        OrderItem item = OrderItem.builder()
                .id(100L)
                .device(device)
                .quantity(2)
                .unitPrice(BigDecimal.valueOf(500_000))
                .totalPrice(BigDecimal.valueOf(1_000_000))
                .build();

        Order order = Order.builder()
                .id(orderId)
                .orderCode("ORD-TEST01")
                .account(owner)
                .status(status)
                .paymentStatus(PaymentStatus.SUCCESS)
                .subtotal(BigDecimal.valueOf(1_000_000))
                .totalAmount(BigDecimal.valueOf(1_000_000))
                .items(List.of(item))
                .build();
        item.setOrder(order);

        when(staffRepository.findApprovedByBrandIdWithAccount(10L)).thenReturn(List.of(staff));
        return order;
    }

    @Test
    void cancelOverdueUnshippedPaidOrders_cancelsRestoresCreatesRefundAndNotifies() {
        Order order = buildOrder(1L, 101L, 202L, OrderStatus.PAID);
        order.setPaidAt(Instant.now().minus(Duration.ofDays(8)));
        Voucher voucher = mock(Voucher.class);
        order.setVoucher(voucher);
        Device device = order.getItems().get(0).getDevice();

        when(orderRepository.findOverduePaidOrders(any(Instant.class))).thenReturn(List.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        int count = orderService.cancelOverdueUnshippedPaidOrders();

        assertEquals(1, count);
        assertEquals(OrderStatus.CANCELLED, order.getStatus());
        assertNotNull(order.getCancelReason());
        assertTrue(order.getCancelReason().contains("7 ngày"));

        verify(device).revertSold(2);
        verify(deviceRepository).save(device);
        verify(voucher).returnVoucher();
        verify(refundService).createOrderCancelRefund(order);
        verify(notificationService).sendRealtimeNotification(
                eq(101L),
                eq("ORDER_AUTO_CANCEL_UNSHIPPED_1_CLIENT"),
                anyString(),
                contains("ORD-TEST01"),
                eq(NotificationType.ORDER_CANCELLED),
                eq("ORDER"),
                eq(1L),
                eq("/client/account?tab=orders")
        );
        verify(notificationService).sendRealtimeNotification(
                eq(202L),
                eq("ORDER_AUTO_CANCEL_UNSHIPPED_1_STAFF_202"),
                anyString(),
                contains("ORD-TEST01"),
                eq(NotificationType.ORDER_CANCELLED),
                eq("ORDER"),
                eq(1L),
                eq("/staff/orders/1")
        );
    }

    @Test
    void autoCompleteOverdueShippingOrders_completesOrderAndNotifies() {
        Order order = buildOrder(2L, 101L, 202L, OrderStatus.PROCESSING);
        Instant shippedAt = Instant.now().minus(Duration.ofDays(8));
        order.setShippedAt(shippedAt);

        when(orderRepository.findOverdueShippingOrders(any(Instant.class))).thenReturn(List.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        int count = orderService.autoCompleteOverdueShippingOrders();

        assertEquals(1, count);
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        assertEquals(shippedAt.plus(Duration.ofDays(OrderService.SHIPPING_AUTO_COMPLETE_DAYS)), order.getCompletedAt());

        verify(notificationService).sendRealtimeNotification(
                eq(101L),
                eq("ORDER_AUTO_COMPLETED_2_CLIENT"),
                anyString(),
                contains("ORD-TEST01"),
                eq(NotificationType.ORDER_COMPLETED),
                eq("ORDER"),
                eq(2L),
                eq("/client/account?tab=orders")
        );
        verify(notificationService).sendRealtimeNotification(
                eq(202L),
                eq("ORDER_AUTO_COMPLETED_2_STAFF_202"),
                anyString(),
                contains("ORD-TEST01"),
                eq(NotificationType.ORDER_COMPLETED),
                eq("ORDER"),
                eq(2L),
                eq("/staff/orders/2")
        );
    }

    @Test
    void autoCompleteOverdueShippingOrders_backfillsHistoricalCompletedAt() {
        Order order = buildOrder(6L, 101L, 202L, OrderStatus.PROCESSING);
        Instant createdAt = Instant.now().minus(Duration.ofDays(200));
        order.setShippedAt(null);
        order.setUpdatedAt(null);
        order.setCreatedAt(createdAt);

        when(orderRepository.findOverdueShippingOrders(any(Instant.class))).thenReturn(List.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        int count = orderService.autoCompleteOverdueShippingOrders();

        assertEquals(1, count);
        assertEquals(OrderStatus.COMPLETED, order.getStatus());
        Instant expectedCompletedAt = createdAt.plus(Duration.ofDays(OrderService.SHIPPING_AUTO_COMPLETE_DAYS));
        assertEquals(expectedCompletedAt, order.getCompletedAt());
        assertTrue(Duration.between(order.getCompletedAt(), Instant.now()).toDays() > 7);
    }

    @Test
    void getOrdersByAccount_appliesDefaultCreatedAtDescSortWhenUnsorted() {
        when(orderRepository.findByStatusAndCreatedAtBefore(eq(OrderStatus.PENDING_PAYMENT), any(Instant.class)))
                .thenReturn(List.of());
        when(orderRepository.findOverduePaidOrders(any(Instant.class))).thenReturn(List.of());
        when(orderRepository.findOverdueShippingOrders(any(Instant.class))).thenReturn(List.of());
        when(orderRepository.findByAccountId(eq(101L), any(Pageable.class))).thenReturn(Page.empty());

        orderService.getOrdersByAccount(101L, PageRequest.of(0, 20));

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(orderRepository).findByAccountId(eq(101L), pageableCaptor.capture());
        Sort.Order createdAtOrder = pageableCaptor.getValue().getSort().getOrderFor("createdAt");
        assertNotNull(createdAtOrder);
        assertEquals(Sort.Direction.DESC, createdAtOrder.getDirection());
    }

    @Test
    void confirmOrderReceivedByUser_completesOwnerProcessingOrder() {
        Order order = buildOrder(3L, 101L, 202L, OrderStatus.PROCESSING);
        Device device = order.getItems().get(0).getDevice();
        when(device.getId()).thenReturn(50L);
        when(device.getName()).thenReturn("May cham soc da");
        when(device.getImage()).thenReturn("img.png");

        when(orderRepository.findById(3L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(clientRepository.findByAccount(order.getAccount())).thenReturn(Optional.empty());
        when(refundRepository.findTopByOrderIdOrderByRequestedAtDesc(3L)).thenReturn(Optional.empty());

        OrderResponse response = orderService.confirmOrderReceivedByUser(3L, 101L);

        assertEquals(OrderStatus.COMPLETED, response.getStatus());
        assertNotNull(order.getCompletedAt());
        assertNotNull(response.getCompletedAt());
        verify(notificationService).createOrderNotification(order.getAccount(), order, "ORDER_COMPLETED");
        verify(notificationService).sendRealtimeNotification(
                eq(202L),
                eq("ORDER_CLIENT_CONFIRMED_3_STAFF_202"),
                anyString(),
                contains("ORD-TEST01"),
                eq(NotificationType.ORDER_COMPLETED),
                eq("ORDER"),
                eq(3L),
                eq("/staff/orders/3")
        );
    }

    @Test
    void confirmOrderReceivedByUser_throwsForNonOwner() {
        Account owner = new Account();
        owner.setId(101L);
        Order order = Order.builder()
                .id(4L)
                .orderCode("ORD-TEST04")
                .account(owner)
                .status(OrderStatus.PROCESSING)
                .items(List.of())
                .build();
        when(orderRepository.findById(4L)).thenReturn(Optional.of(order));

        assertThrows(InvalidRequestException.class, () -> orderService.confirmOrderReceivedByUser(4L, 999L));
    }

    @Test
    void confirmOrderReceivedByUser_throwsForNonShippingOrder() {
        Account owner = new Account();
        owner.setId(101L);
        Order order = Order.builder()
                .id(5L)
                .orderCode("ORD-TEST05")
                .account(owner)
                .status(OrderStatus.PAID)
                .items(List.of())
                .build();
        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));

        assertThrows(InvalidRequestException.class, () -> orderService.confirmOrderReceivedByUser(5L, 101L));
    }
}
