package com.carevia.refund.repository;

import com.carevia.refund.entity.RefundEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface RefundEvidenceRepository extends JpaRepository<RefundEvidence, Long> {
    List<RefundEvidence> findByRefundIdOrderByCreatedAtAsc(Long refundId);
    List<RefundEvidence> findByIsDraftTrueAndCreatedAtBefore(Instant cutoff);
}
