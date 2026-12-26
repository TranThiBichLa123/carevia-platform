package com.carevia.ai.service;

import com.carevia.user.entity.Account;
import com.carevia.ai.entity.AiConversation;
import com.carevia.ai.entity.AiMessage;
import com.carevia.user.repository.AccountRepository;
import com.carevia.ai.repository.AiConversationRepository;
import com.carevia.ai.repository.AiMessageRepository;
import com.carevia.shared.constant.aichatbot.AiConversationStatus;
import com.carevia.shared.constant.aichatbot.AiMessageRole;
import com.carevia.shared.constant.aichatbot.AiMessageStatus;
import com.carevia.shared.constant.aichatbot.AiResponseType;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AiConversationService {

    private final AiConversationRepository conversationRepository;
    private final AiMessageRepository messageRepository;
    private final AccountRepository accountRepository;

    // =====================================================
    // GET OR CREATE CONVERSATION
    // =====================================================

    @Transactional
    public AiConversation getOrCreateConversation(
            Long conversationId,
            String email) {

        // Nếu FE đã gửi conversationId
        // -> tiếp tục conversation hiện tại
        if (conversationId != null) {

            return conversationRepository
                    .findByIdAndCustomerAccount_Email(
                            conversationId,
                            email)
                    .orElseThrow(
                            () -> new IllegalArgumentException(
                                    "Không tìm thấy cuộc hội thoại AI"));
        }

        // Nếu chưa có conversationId
        // -> tạo conversation mới
        Account account = accountRepository
                .findByEmail(email)
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "Không tìm thấy tài khoản"));

        OffsetDateTime now = OffsetDateTime.now();

        AiConversation conversation = AiConversation.builder()
                .customerAccount(account)
                .status(AiConversationStatus.ACTIVE)
                .lastMessageAt(now)
                .createdAt(now)
                .updatedAt(now)
                .build();

        return conversationRepository.save(conversation);
    }

    // =====================================================
    // SAVE USER MESSAGE
    // =====================================================

    @Transactional
    public AiMessage saveUserMessage(
            AiConversation conversation,
            String content) {

        int sequenceNo = getNextSequence(conversation.getId());

        AiMessage message = AiMessage.builder()
                .conversation(conversation)
                .sequenceNo(sequenceNo)
                .role(AiMessageRole.USER)
                .content(content)
                .status(AiMessageStatus.COMPLETED)
                .responseType(null)
                .suggestedDeviceIds(List.of())
                .completedAt(OffsetDateTime.now())
                .build();

        AiMessage saved = messageRepository.save(message);

        touchConversation(conversation);

        return saved;
    }

    // =====================================================
    // SAVE ASSISTANT MESSAGE
    // =====================================================

    @Transactional
    public AiMessage saveAssistantMessage(
            AiConversation conversation,
            String content,
            List<Long> suggestedDeviceIds) {

        return saveAssistantMessage(
                conversation,
                content,
                suggestedDeviceIds,
                AiResponseType.ANSWER,
                null,
                null,
                null
        );
    }

    @Transactional
    public AiMessage saveAssistantMessage(
            AiConversation conversation,
            String content,
            List<Long> suggestedDeviceIds,
            AiResponseType responseType,
            String modelName,
            String promptVersion,
            Integer latencyMs) {

        int sequenceNo = getNextSequence(conversation.getId());

        AiMessage message = AiMessage.builder()
                .conversation(conversation)
                .sequenceNo(sequenceNo)
                .role(AiMessageRole.ASSISTANT)
                .content(content)
                .status(responseType == AiResponseType.ERROR ? AiMessageStatus.FAILED : AiMessageStatus.COMPLETED)
                .responseType(responseType != null ? responseType : AiResponseType.ANSWER)
                .modelName(modelName)
                .promptVersion(promptVersion)
                .latencyMs(latencyMs)

                // Lưu những device chatbot vừa đề xuất
                .suggestedDeviceIds(
                        suggestedDeviceIds != null
                                ? suggestedDeviceIds
                                : List.of())

                .completedAt(OffsetDateTime.now())
                .build();

        AiMessage saved = messageRepository.save(message);

        touchConversation(conversation);

        return saved;
    }

    // =====================================================
    // GET RECENT MESSAGES
    // =====================================================

    @Transactional(readOnly = true)
    public List<AiMessage> getRecentMessages(
            Long conversationId) {

        List<AiMessage> messages = new ArrayList<>(
                messageRepository
                        .findTop10ByConversation_IdOrderBySequenceNoDesc(
                                conversationId));

        /*
         * Repository trả:
         *
         * message 10
         * message 9
         * message 8
         *
         * Nhưng Gemini cần:
         *
         * message 8
         * message 9
         * message 10
         */
        Collections.reverse(messages);

        return messages;
    }

    // =====================================================
    // GET NEXT SEQUENCE
    // =====================================================

    private int getNextSequence(
            Long conversationId) {

        return messageRepository
                .findTopByConversation_IdOrderBySequenceNoDesc(
                        conversationId)
                .map(message -> message.getSequenceNo() + 1)
                .orElse(1);
    }

    // =====================================================
    // UPDATE CONVERSATION
    // =====================================================

    private void touchConversation(
            AiConversation conversation) {

        OffsetDateTime now = OffsetDateTime.now();

        conversation.setLastMessageAt(now);
        conversation.setUpdatedAt(now);

        conversationRepository.save(conversation);
    }

    @Transactional(readOnly = true)
    public List<Long> getLastSuggestedDeviceIds(Long conversationId) {
        return messageRepository
                .findTop10ByConversation_IdOrderBySequenceNoDesc(conversationId)
                .stream()
                .filter(message -> message.getRole() == AiMessageRole.ASSISTANT)
                .map(AiMessage::getSuggestedDeviceIds)
                .filter(ids -> ids != null && !ids.isEmpty())
                .findFirst()
                .orElse(List.of());
    }

    

}