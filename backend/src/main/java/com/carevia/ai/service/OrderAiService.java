package com.carevia.ai.service;

import com.carevia.order.entity.Order;
import com.carevia.order.repository.OrderRepository;
import com.carevia.shared.constant.OrderStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class OrderAiService {

    private final OrderRepository orderRepository;

    public OrderAiService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    /**
     * Lấy 5 đơn hàng gần nhất bao gồm thông tin chi tiết sản phẩm (OrderItem) an toàn cho AI đọc context.
     */
    public List<Order> getRecentOrders(Long accountId) {
        return orderRepository
                .findOrdersWithItemsByAccountId(accountId)
                .stream()
                .limit(5)
                .toList();
    }

    /**
     * Lấy duy nhất đơn hàng mới nhất và đầy đủ chi tiết sản phẩm.
     */
    public Order getLatestOrder(Long accountId) {
        return orderRepository
                .findOrdersWithItemsByAccountId(accountId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    /**
     * Lấy danh sách tối đa 5 đơn hàng lọc theo trạng thái cụ thể.
     */
    public List<Order> getOrdersByStatus(
            Long accountId,
            OrderStatus status) {
        return orderRepository
                .findOrdersWithItemsByAccountId(accountId)
                .stream()
                .filter(order -> order.getStatus() == status)
                .limit(5)
                .toList();
    }
}
