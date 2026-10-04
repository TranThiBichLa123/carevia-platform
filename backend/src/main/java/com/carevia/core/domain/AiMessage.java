package com.carevia.core.domain;

import com.carevia.shared.constant.aichatbot.AiMessageRole;
import com.carevia.shared.constant.aichatbot.AiMessageStatus;
import com.carevia.shared.constant.aichatbot.AiResponseType;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_messages", uniqueConstraints = {
        @UniqueConstraint(name = "uk_ai_message_sequence", columnNames = { "conversation_id", "sequence_no" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conversation_id", nullable = false)
    private AiConversation conversation;

    @Column(name = "sequence_no", nullable = false)
    private Integer sequenceNo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AiMessageRole role;

    @Column(columnDefinition = "TEXT")
    private String content;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reply_to_message_id")
    private AiMessage replyToMessage;

    @Column(name = "client_request_id")
    private UUID clientRequestId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AiMessageStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "response_type", length = 30)
    private AiResponseType responseType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "suggested_device_ids", columnDefinition = "jsonb", nullable = false)
    @Builder.Default
    private List<Long> suggestedDeviceIds = new ArrayList<>();

    @Column(name = "model_name", length = 100)
    private String modelName;

    @Column(name = "prompt_version", length = 50)
    private String promptVersion;

    @Column(name = "latency_ms")
    private Integer latencyMs;

    @Column(name = "error_code", length = 100)
    private String errorCode;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = OffsetDateTime.now();
        }
    }
}