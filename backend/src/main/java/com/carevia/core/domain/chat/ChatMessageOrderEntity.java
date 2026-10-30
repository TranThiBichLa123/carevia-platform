package com.carevia.core.domain.chat;

import com.carevia.core.domain.Order;
import jakarta.persistence.*;
import lombok.*;

/**
 * Liên kết tin nhắn loại ORDER với đơn hàng thực tế.
 * Trạng thái đơn luôn đọc trực tiếp từ Order khi render.
 */
@Entity
@Table(name = "chat_message_orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageOrderEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "message_id", nullable = false, unique = true)
    private ChatMessageEntity message;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;
}
