package com.carevia.ai.entity;

import com.carevia.shared.constant.aichatbot.AiActionStatus;
import com.carevia.shared.constant.aichatbot.AiActionType;
import com.carevia.shared.entity.BaseEntity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import com.carevia.user.entity.Account;

@Entity
@Table(name = "ai_pending_actions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiPendingAction extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Conversation đang thực hiện action
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "conversation_id",
            nullable = false
    )
    private AiConversation conversation;

    // User sở hữu action
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "account_id",
            nullable = false
    )
    private Account account;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "action_type",
            nullable = false,
            length = 50
    )
    private AiActionType actionType;

    /*
     * Ví dụ:
     * BOOKING
     *
     * Sau này có thể:
     * ORDER
     * PROFILE
     */
    @Column(
            name = "target_type",
            nullable = false,
            length = 50
    )
    private String targetType;

    /*
     * ID của booking/order/... cần thao tác
     */
    @Column(
            name = "target_id",
            nullable = false
    )
    private Long targetId;

    /*
     * Dữ liệu phụ của action.
     *
     * V1 có thể chứa JSON dạng:
     * {"reason":"Người dùng yêu cầu hủy qua chatbot"}
     */
    @Column(
            name = "payload",
            columnDefinition = "TEXT"
    )
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private AiActionStatus status =
            AiActionStatus.WAITING_CONFIRMATION;

    /*
     * Confirmation không nên tồn tại mãi.
     */
    @Column(
            name = "expires_at",
            nullable = false
    )
    private Instant expiresAt;
}