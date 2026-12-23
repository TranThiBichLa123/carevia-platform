package com.carevia.core.repository;

import com.carevia.core.domain.RefundHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RefundHistoryRepository extends JpaRepository<RefundHistory, Long> {
    List<RefundHistory> findByRefundIdOrderByCreatedAtAsc(Long refundId);
}
