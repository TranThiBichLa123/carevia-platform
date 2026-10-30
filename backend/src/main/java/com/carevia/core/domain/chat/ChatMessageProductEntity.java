package com.carevia.core.domain.chat;

import com.carevia.core.domain.Device;
import jakarta.persistence.*;
import lombok.*;

/**
 * Liên kết tin nhắn với sản phẩm (Device) thực tế trong hệ thống.
 * Một tin nhắn loại PRODUCT có thể đính kèm 1-5 sản phẩm.
 * Giá/tồn kho luôn đọc trực tiếp từ Device khi render, không lưu trùng.
 */
@Entity
@Table(name = "chat_message_products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageProductEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "message_id", nullable = false)
    private ChatMessageEntity message;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "device_id", nullable = false)
    private Device device;
}
