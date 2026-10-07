package com.carevia.core.repository;


import com.carevia.core.domain.chat.ChatMessageEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Long> {
    // Lấy 50 tin nhắn mới nhất sắp xếp theo thời gian
    List<ChatMessageEntity> findTop50ByOrderByTimestampAsc();
}