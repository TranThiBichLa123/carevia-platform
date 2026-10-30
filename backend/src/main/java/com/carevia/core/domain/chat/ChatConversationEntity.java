package com.carevia.core.domain.chat;

import com.carevia.core.domain.Account;
import com.carevia.core.domain.Brand;
import com.carevia.core.domain.Staff;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "chat_conversations",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_chat_conversation_client_brand",
                columnNames = {"client_id", "brand_id"}
        )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatConversationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Account client;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    @Column(name = "last_message", length = 2000)
    private String lastMessage;

    @Column(name = "last_message_at")
    private Instant lastMessageAt;

    /** Trạng thái xử lý phía shop: OPEN / PENDING (chờ phản hồi) / RESOLVED (đã giải quyết) */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @ColumnDefault("'OPEN'")
    @Builder.Default
    private ConversationStatus status = ConversationStatus.OPEN;

    /** Nhãn phân loại hội thoại do nhân viên gắn (vd: "Hỏi sản phẩm", "Khiếu nại") */
    @ElementCollection
    @CollectionTable(name = "chat_conversation_tags", joinColumns = @JoinColumn(name = "conversation_id"))
    @Column(name = "tag", length = 50)
    @Builder.Default
    private List<String> tags = new ArrayList<>();

    /** Nhân viên được phân công phụ trách hội thoại */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_staff_id")
    private Staff assignedStaff;
}
