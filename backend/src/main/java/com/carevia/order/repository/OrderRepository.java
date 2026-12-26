package com.carevia.order.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import com.carevia.order.entity.Order;
import com.carevia.shared.constant.OrderStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

        Optional<Order> findByOrderCode(String orderCode);

        // THÊM: Lấy danh sách đơn hàng cho Client (không phân trang, sắp xếp mới nhất
        // lên đầu)
        List<Order> findByAccountIdOrderByCreatedAtDesc(Long accountId);

        // Giữ lại các hàm phân trang cho Admin/Staff
        Page<Order> findByAccountId(Long accountId, Pageable pageable);

        Page<Order> findByAccountIdAndStatus(Long accountId, OrderStatus status, Pageable pageable);

        List<Order> findByStatus(OrderStatus status);

        List<Order> findByStatusAndCreatedAtBefore(OrderStatus status, Instant cutoff);

        @Query("""
                        SELECT o FROM Order o
                        WHERE o.status = com.carevia.shared.constant.OrderStatus.PAID
                          AND COALESCE(o.paidAt, o.updatedAt, o.createdAt) < :cutoff
                        """)
        List<Order> findOverduePaidOrders(@Param("cutoff") Instant cutoff);

        @Query("""
                        SELECT o FROM Order o
                        WHERE o.status IN (
                            com.carevia.shared.constant.OrderStatus.PROCESSING,
                            com.carevia.shared.constant.OrderStatus.SHIPPING
                        )
                          AND COALESCE(o.shippedAt, o.updatedAt, o.createdAt) < :cutoff
                        """)
        List<Order> findOverdueShippingOrders(@Param("cutoff") Instant cutoff);

        long countByStatus(OrderStatus status);

        // Lấy các đơn mua thiết bị thành công từ một mốc thời gian
        @Query("SELECT o FROM Order o WHERE o.status = com.carevia.shared.constant.OrderStatus.COMPLETED AND o.createdAt >= :startDate")
        List<Order> findCompletedOrdersSince(@Param("startDate") Instant startDate);

        // GHI CHÚ: Nếu hệ thống của bạn có nhiều Staff/Brand khác nhau và cần lọc Order
        // thuộc về Staff đó,
        // bạn cần JOIN qua bảng OrderItem và Device. Ví dụ:
        // @Query("SELECT DISTINCT o FROM Order o JOIN o.items i WHERE i.device.staff.id
        // = :staffId AND o.status = com.carevia.shared.constant.OrderStatus.COMPLETED
        // AND o.createdAt >= :startDate")
        // List<Order> findCompletedOrdersByStaffSince(@Param("staffId") Long staffId,
        // @Param("startDate") Instant startDate);

        // SỬA QUERY: Đảm bảo sử dụng tên trường trong Entity (totalAmount, status,
        // createdAt)
        // Lưu ý: Trong HQL, Enum phải được viết đầy đủ hoặc dùng tên Enum
        @Query("SELECT SUM(o.totalAmount) FROM Order o WHERE o.status = com.carevia.shared.constant.OrderStatus.COMPLETED AND o.createdAt BETWEEN :start AND :end")
        java.math.BigDecimal calculateRevenue(@Param("start") Instant start, @Param("end") Instant end);

        @Query("SELECT COUNT(o) FROM Order o WHERE o.status = com.carevia.shared.constant.OrderStatus.COMPLETED AND o.createdAt BETWEEN :start AND :end")
        long countCompletedOrders(@Param("start") Instant start, @Param("end") Instant end);

        @Query("""
                        SELECT DISTINCT o
                        FROM Order o
                        JOIN o.items item
                        WHERE o.account.id = :accountId
                          AND item.device.id = :deviceId
                          AND o.status = com.carevia.shared.constant.OrderStatus.COMPLETED
                        ORDER BY o.createdAt DESC
                        """)
        List<Order> findCompletedOrdersForDeviceReview(
                        @Param("accountId") Long accountId,
                        @Param("deviceId") Long deviceId,
                        Pageable pageable);

        @Query("""
                        SELECT DISTINCT o
                        FROM Order o
                        LEFT JOIN FETCH o.items i
                        LEFT JOIN FETCH i.device d
                        LEFT JOIN FETCH d.brand
                        WHERE o.account.id = :accountId
                        ORDER BY o.createdAt DESC
                        """)
        List<Order> findOrdersWithItemsByAccountId(
                        @Param("accountId") Long accountId);

        // Đơn hàng của một khách có chứa sản phẩm thuộc brand (phục vụ tra cứu trong chat).
        // Dùng EXISTS thay vì lọc trên JOIN FETCH để Order.items luôn được nạp đầy đủ.
        @Query("""
                        SELECT o
                        FROM Order o
                        WHERE o.account.id = :accountId
                          AND EXISTS (
                              SELECT i.id FROM OrderItem i
                              WHERE i.order = o
                                AND i.device.brand.id = :brandId)
                        ORDER BY o.createdAt DESC
                        """)
        List<Order> findByAccountIdAndBrandId(
                        @Param("accountId") Long accountId,
                        @Param("brandId") Long brandId);

}
