package com.carevia.ai.repository;

import com.carevia.ai.entity.AiPendingAction;
import com.carevia.shared.constant.aichatbot.AiActionStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AiPendingActionRepository
        extends JpaRepository<AiPendingAction, Long> {

    Optional<AiPendingAction>
            findFirstByConversationIdAndAccountIdAndStatusOrderByCreatedAtDesc(
                    Long conversationId,
                    Long accountId,
                    AiActionStatus status
            );
}