package com.carevia.core.repository;


import com.carevia.core.domain.AiConversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AiConversationRepository
        extends JpaRepository<AiConversation, Long> {

    Optional<AiConversation>
        findByIdAndCustomerAccount_Email(
            Long id,
            String email
        );
}