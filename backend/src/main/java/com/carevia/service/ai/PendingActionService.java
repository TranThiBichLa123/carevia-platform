package com.carevia.service.ai;

import com.carevia.core.domain.Account;
import com.carevia.core.domain.AiConversation;
import com.carevia.core.domain.AiPendingAction;
import com.carevia.core.repository.AiPendingActionRepository;
import com.carevia.shared.constant.aichatbot.AiActionStatus;
import com.carevia.shared.constant.aichatbot.AiActionType;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PendingActionService {

    private final AiPendingActionRepository aiPendingActionRepository;

    // =========================
    // CREATE
    // =========================

    @Transactional
    public AiPendingAction createCancelBookingAction(
            AiConversation conversation,
            Account account,
            Long bookingId) {

        AiPendingAction action =
                AiPendingAction.builder()
                        .conversation(conversation)
                        .account(account)
                        .actionType(AiActionType.CANCEL_BOOKING)
                        .targetType("BOOKING")
                        .targetId(bookingId)
                        .status(AiActionStatus.WAITING_CONFIRMATION)

                        // User có 10 phút để xác nhận
                        .expiresAt(
                                Instant.now()
                                        .plus(
                                                10,
                                                ChronoUnit.MINUTES
                                        )
                        )
                        .build();

        return aiPendingActionRepository.save(action);
    }

    // =========================
    // FIND CURRENT ACTION
    // =========================

    @Transactional
    public Optional<AiPendingAction> findPendingAction(
            Long conversationId,
            Long accountId) {

        Optional<AiPendingAction> optionalAction =
                aiPendingActionRepository
                        .findFirstByConversationIdAndAccountIdAndStatusOrderByCreatedAtDesc(
                                conversationId,
                                accountId,
                                AiActionStatus.WAITING_CONFIRMATION
                        );

        if (optionalAction.isEmpty()) {
            return Optional.empty();
        }

        AiPendingAction action =
                optionalAction.get();

        // Action đã hết hạn
        if (action.getExpiresAt() != null
                && action.getExpiresAt()
                        .isBefore(Instant.now())) {

            action.setStatus(
                    AiActionStatus.EXPIRED
            );

            aiPendingActionRepository.save(action);

            return Optional.empty();
        }

        return Optional.of(action);
    }

    // =========================
    // EXECUTED
    // =========================

    @Transactional
    public void markExecuted(
            AiPendingAction action) {

        action.setStatus(
                AiActionStatus.EXECUTED
        );

        aiPendingActionRepository.save(action);
    }

    // =========================
    // CANCELLED BY USER
    // =========================

    @Transactional
    public void markCancelled(
            AiPendingAction action) {

        action.setStatus(
                AiActionStatus.CANCELLED
        );

        aiPendingActionRepository.save(action);
    }
}