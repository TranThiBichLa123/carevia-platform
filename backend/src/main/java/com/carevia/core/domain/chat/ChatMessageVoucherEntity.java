package com.carevia.core.domain.chat;

import com.carevia.core.domain.Voucher;
import jakarta.persistence.*;
import lombok.*;

/**
 * Liên kết tin nhắn loại VOUCHER với voucher thực tế.
 * Điều kiện/hạn dùng luôn đọc trực tiếp từ Voucher khi render.
 */
@Entity
@Table(name = "chat_message_vouchers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessageVoucherEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "message_id", nullable = false, unique = true)
    private ChatMessageEntity message;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "voucher_id", nullable = false)
    private Voucher voucher;
}
