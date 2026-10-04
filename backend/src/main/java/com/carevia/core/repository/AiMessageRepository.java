package com.carevia.core.repository;


import com.carevia.core.domain.AiMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AiMessageRepository
        extends JpaRepository<AiMessage, Long> {

    List<AiMessage>
        findTop10ByConversation_IdOrderBySequenceNoDesc(
            Long conversationId
        );

    Optional<AiMessage>
        findTopByConversation_IdOrderBySequenceNoDesc(
            Long conversationId
        );
}