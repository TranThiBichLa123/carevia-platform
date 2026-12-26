package com.carevia.chat.repository;


import com.carevia.chat.entity.ChatMessageEntity;
import com.carevia.chat.entity.MessageSender;
import com.carevia.chat.entity.MessageStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {
    List<ChatMessageEntity> findTop100ByConversationIdOrderByTimestampDescIdDesc(Long conversationId);

    long countByConversationIdAndSenderTypeAndStatusIn(
            Long conversationId,
            MessageSender senderType,
            List<MessageStatus> statuses);
}