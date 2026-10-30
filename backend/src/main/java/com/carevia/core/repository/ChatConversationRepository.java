package com.carevia.core.repository;

import com.carevia.core.domain.chat.ChatConversationEntity;
import com.carevia.core.domain.chat.ConversationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatConversationRepository extends JpaRepository<ChatConversationEntity, Long> {
    Optional<ChatConversationEntity> findByClient_IdAndBrand_Id(Long clientId, Long brandId);

    List<ChatConversationEntity> findByClient_IdOrderByLastMessageAtDesc(Long clientId);

    List<ChatConversationEntity> findByBrand_IdOrderByLastMessageAtDesc(Long brandId);

    List<ChatConversationEntity> findByClient_IdAndStatusOrderByLastMessageAtDesc(Long clientId, ConversationStatus status);

    List<ChatConversationEntity> findByBrand_IdAndStatusOrderByLastMessageAtDesc(Long brandId, ConversationStatus status);

    boolean existsByClient_IdAndBrand_Id(Long clientId, Long brandId);
}
