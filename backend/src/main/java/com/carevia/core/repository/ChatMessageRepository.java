package com.carevia.core.repository;


import com.carevia.core.domain.chat.ChatMessageEntity;
import com.carevia.core.domain.chat.MessageSender;
import com.carevia.core.domain.chat.MessageStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {
    List<ChatMessageEntity> findTop100ByConversationIdOrderByTimestampDescIdDesc(Long conversationId);

    long countByConversationIdAndSenderTypeAndStatusIn(
            Long conversationId,
            MessageSender senderType,
            List<MessageStatus> statuses);
}